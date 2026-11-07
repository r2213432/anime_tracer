from fastapi import FastAPI

app = FastAPI()


print("iniciando server...")
@app.get("/")
async def root():
    return {"mensaje": "Hola mundo"}

# FastAPI
@app.get("/health")
def health():
    return {"status": "ok"}
