import pandas as pd
import numpy as np

from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans


# --------------------------------------------------
# MACHINE LEARNING DATASET SUMMARY
# --------------------------------------------------

def dataset_ml_summary(df):

    numeric_df = (
        df
        .select_dtypes(
            include=np.number
        )
        .copy()
    )


    if numeric_df.shape[1] < 2:

        return {

            "available": False,

            "message":
            "At least two numeric columns are required for clustering."

        }


    # ------------------------------------------
    # HANDLE MISSING VALUES
    # ------------------------------------------

    numeric_df = (
        numeric_df
        .fillna(
            numeric_df.mean()
        )
    )


    # ------------------------------------------
    # STANDARDIZATION
    # ------------------------------------------

    scaler = StandardScaler()


    scaled_data = (
        scaler
        .fit_transform(
            numeric_df
        )
    )


    # ------------------------------------------
    # CLUSTERING
    # ------------------------------------------

    number_of_clusters = min(
        3,
        len(numeric_df)
    )


    if number_of_clusters < 2:

        return {

            "available": False,

            "message":
            "Not enough records for clustering."

        }


    model = KMeans(

        n_clusters=
        number_of_clusters,

        random_state=42,

        n_init=10

    )


    labels = (
        model
        .fit_predict(
            scaled_data
        )
    )


    cluster_counts = (
        pd.Series(labels)
        .value_counts()
        .sort_index()
        .to_dict()
    )


    return {

        "available": True,

        "algorithm":
        "K-Means Clustering",

        "features":
        list(
            numeric_df.columns
        ),

        "clusters":
        int(
            number_of_clusters
        ),

        "cluster_counts":
        {
            str(k): int(v)
            for k, v
            in cluster_counts.items()
        }

    }