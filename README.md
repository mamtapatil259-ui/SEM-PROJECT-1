# Automatic Data Visualization and Analytics System

Stack: HTML, CSS, JavaScript | Python, Flask | Pandas, NumPy, Plotly, Scikit-learn | SQLite | Power BI, Tableau.

Run on Windows:
1. `py -m venv venv`
2. `venv\Scripts\Activate.ps1`
3. `python -m pip install -r requirements.txt`
4. `python app.py`
5. Open http://127.0.0.1:5000

Power BI/Tableau are the external BI/reporting layer; Plotly powers the web dashboard.


## Power BI workflow

1. Start the Flask app and upload a dataset.
2. Optionally clean/edit the dataset in the dashboard.
3. Click **Visualize in Power BI** to download `powerbi_dataset.csv` containing the current working dataset.
4. Open Power BI Desktop → **Get data** → **Text/CSV**, select the downloaded file, and choose **Load**.
5. Build visuals and save the report as a `.pbix` file.

Note: this starter integration exports the current dataset; it does not automatically open Power BI or synchronize new uploads into Power BI.

