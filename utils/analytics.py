import numpy as np
import pandas as pd


def generate_kpis(df):
    k = [
        {"label": "Total Records", "value": int(len(df)), "kind": "count"},
        {"label": "Total Columns", "value": int(len(df.columns)), "kind": "count"},
        {"label": "Missing Values", "value": int(df.isna().sum().sum()), "kind": "count"},
        {"label": "Duplicate Rows", "value": int(df.duplicated().sum()), "kind": "count"},
    ]
    nums = df.select_dtypes(include=np.number)
    if not nums.empty:
        for c in list(nums.columns)[:3]:
            k.append({"label": f"Average {c}", "value": round(float(nums[c].mean()), 2), "kind": "average"})
    return k


def generate_insights(df):
    insights = []
    miss = int(df.isna().sum().sum())
    dup = int(df.duplicated().sum())
    insights.append("No missing values were detected." if miss == 0 else f"The dataset contains {miss:,} missing values that may need cleaning.")
    insights.append("No duplicate rows were detected." if dup == 0 else f"There are {dup:,} duplicate rows.")

    nums = df.select_dtypes(include=np.number)
    for c in nums.columns[:4]:
        s = nums[c].dropna()
        if not s.empty:
            insights.append(f"{c}: average {s.mean():,.2f}, minimum {s.min():,.2f}, maximum {s.max():,.2f}.")

    cats = df.select_dtypes(exclude=np.number)
    for c in cats.columns[:3]:
        v = df[c].value_counts(dropna=True)
        if not v.empty:
            insights.append(f"{c}: most frequent value is '{v.index[0]}' ({int(v.iloc[0]):,} records).")

    if len(df) > 1 and not nums.empty:
        corr = nums.corr(numeric_only=True)
        pairs = []
        cols = list(corr.columns)
        for i, a in enumerate(cols):
            for b in cols[i + 1:]:
                value = corr.loc[a, b]
                if pd.notna(value):
                    pairs.append((abs(value), value, a, b))
        if pairs:
            _, value, a, b = max(pairs)
            insights.append(f"Strongest numeric relationship: {a} vs {b} (correlation {value:.2f}).")
    return insights
