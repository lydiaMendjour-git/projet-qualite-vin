FROM python:3.13-slim
WORKDIR /projet
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn
COPY data data
COPY modeles modeles
COPY vin vin
COPY app app
COPY rapport/resultats.json rapport/resultats.json
RUN useradd --create-home vin
USER vin
EXPOSE 5000
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app.app:app"]
