from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import json
from pathlib import Path
import uvicorn

app = FastAPI()

# Allow frontend to access backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = Path(__file__).parent / "gridData.json"

@app.get("/api/grids")
def get_grids():
    with open(DATA_PATH) as f:
        return json.load(f)

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
