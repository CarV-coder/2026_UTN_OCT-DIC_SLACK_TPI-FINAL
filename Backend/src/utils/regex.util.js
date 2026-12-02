/*
Escapa los caracteres especiales de una expresion regular.
Sin esto, el usuario puede inyectar regex (por ejemplo "(a+)+$")
y provocar un ReDoS que bloquea el event loop del servidor.
*/
export function escapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export default escapeRegex
