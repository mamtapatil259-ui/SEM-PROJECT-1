import pandas as pd
import plotly.express as px

# A reusable, presentation-friendly palette. Plotly will cycle through these
# colours when a chart contains multiple categories/series.
CHART_COLORS = [
    "#2563EB",  # blue
    "#DB2777",  # pink
    "#059669",  # green
    "#F97316",  # orange
    "#7C3AED",  # purple
    "#0891B2",  # cyan
    "#EAB308",  # yellow
    "#DC2626",  # red
    "#0F766E",  # teal
    "#9333EA",  # violet
]


def _apply_common(fig):
    """Keep all charts visually consistent and colourful."""
    fig.update_layout(
        colorway=CHART_COLORS,
        template="plotly_white",
        margin=dict(l=45, r=20, t=55, b=45),
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="left", x=0),
    )
    return fig


def create_chart(df, typ, x, y=None, title="Visualization"):
    if x not in df.columns:
        raise ValueError("Invalid X column")
    if y and y not in df.columns:
        raise ValueError("Invalid Y column")

    if typ == "bar":
        if y and pd.api.types.is_numeric_dtype(df[y]):
            d = (
                df.groupby(x, dropna=False)[y]
                .sum()
                .reset_index()
                .sort_values(y, ascending=False)
                .head(30)
            )
            return _apply_common(
                px.bar(
                    d,
                    x=x,
                    y=y,
                    title=title,
                    color=x,
                    color_discrete_sequence=CHART_COLORS,
                )
            )
        d = df[x].value_counts(dropna=False).head(30).reset_index()
        d.columns = [x, "count"]
        return _apply_common(
            px.bar(
                d,
                x=x,
                y="count",
                title=title,
                color=x,
                color_discrete_sequence=CHART_COLORS,
            )
        )

    if typ == "line":
        return _apply_common(
            px.line(
                df.head(5000),
                x=x,
                y=y,
                title=title,
                markers=True,
                color_discrete_sequence=CHART_COLORS,
            )
        )

    if typ == "area":
        return _apply_common(
            px.area(
                df.head(5000),
                x=x,
                y=y,
                title=title,
                color_discrete_sequence=CHART_COLORS,
            )
        )

    if typ == "scatter":
        if not y:
            raise ValueError("Scatter plot requires a Y column")
        return _apply_common(
            px.scatter(
                df.head(5000),
                x=x,
                y=y,
                title=title,
                color_discrete_sequence=CHART_COLORS,
            )
        )

    if typ == "histogram":
        return _apply_common(
            px.histogram(
                df,
                x=x,
                title=title,
                color_discrete_sequence=CHART_COLORS,
            )
        )

    if typ == "pie":
        d = df[x].value_counts(dropna=False).head(15).reset_index()
        d.columns = [x, "count"]
        return _apply_common(
            px.pie(
                d,
                names=x,
                values="count",
                title=title,
                color_discrete_sequence=CHART_COLORS,
            )
        )

    raise ValueError("Unsupported chart type")
