import json
import os
import pandas as pd
import numpy as np


def _read_json(path):
    try:
        return pd.read_json(path)
    except ValueError:
        # Handles newline-delimited JSON.
        return pd.read_json(path, lines=True)


def load_dataset(path):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".csv":
        df = pd.read_csv(path)
    elif ext in (".tsv", ".txt"):
        df = pd.read_csv(path, sep="\t")
    elif ext in (".xlsx", ".xls"):
        df = pd.read_excel(path)
    elif ext in (".json", ".jsonl"):
        df = _read_json(path)
    elif ext == ".parquet":
        df = pd.read_parquet(path)
    elif ext == ".xml":
        df = pd.read_xml(path)
    else:
        raise ValueError("Unsupported file format.")

    if df.empty:
        raise ValueError("The dataset is empty.")

    # Convert numeric-looking text columns so charts and KPIs work automatically.
    for c in df.columns:
        if df[c].dtype == "object" or pd.api.types.is_string_dtype(df[c]):
            numeric = pd.to_numeric(df[c], errors="coerce")
            if len(df) and numeric.notna().mean() >= 0.90:
                df[c] = numeric
    return df


def dataset_summary(df):
    numeric = df.select_dtypes(include=np.number)
    categorical = df.select_dtypes(exclude=np.number)
    return {
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "missing_values": int(df.isna().sum().sum()),
        "duplicates": int(df.duplicated().sum()),
        "numeric_columns": int(len(numeric.columns)),
        "categorical_columns": int(len(categorical.columns)),
    }


def column_profile(df):
    out = []
    for c in df.columns:
        s = df[c]
        typ = "numeric" if pd.api.types.is_numeric_dtype(s) else "categorical"
        p = {
            "name": str(c),
            "type": typ,
            "unique": int(s.nunique(dropna=True)),
            "missing": int(s.isna().sum()),
        }
        if typ == "numeric":
            z = s.dropna()
            p.update(
                mean=None if z.empty else round(float(z.mean()), 4),
                min=None if z.empty else float(z.min()),
                max=None if z.empty else float(z.max()),
            )
        out.append(p)
    return out


def clean_dataset(df, remove_duplicates=True, trim_strings=True, fill_numeric=False, drop_null_rows=False):
    before = len(df)
    w = df.copy()
    if trim_strings:
        for c in w.select_dtypes(include=["object", "string"]).columns:
            w[c] = w[c].astype("string").str.strip()
    dup_before = int(w.duplicated().sum())
    if remove_duplicates:
        w = w.drop_duplicates()
    if fill_numeric:
        for c in w.select_dtypes(include=np.number).columns:
            if w[c].isna().any():
                w[c] = w[c].fillna(w[c].mean())
    if drop_null_rows:
        w = w.dropna()
    return w, {
        "rows_before": int(before),
        "rows_after": int(len(w)),
        "duplicates_removed": dup_before if remove_duplicates else 0,
        "missing_after": int(w.isna().sum().sum()),
    }
