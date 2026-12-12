# Caché en memoria con caducidad, para no superar las 30 peticiones por minuto
# de AniList.
#
# Basta con un diccionario  clave -> (momento_de_caducidad, valor).
# Usa time.monotonic() para medir el tiempo (no le afectan los cambios de hora).
# Se vacía al reiniciar el servicio, y está bien.
#
# Hazlo DESPUÉS de que las búsquedas funcionen sin caché.


def get(key: str):
    """Devuelve el valor guardado, o None si no está o ya caducó."""
    raise NotImplementedError  # TODO


def set(key: str, value, ttl_seconds: int = 600) -> None:
    """Guarda el valor durante ttl_seconds."""
    raise NotImplementedError  # TODO
