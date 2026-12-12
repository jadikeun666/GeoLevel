// Pendaftaran Service Worker cache tile (docs/outdoor.md, 21.4).
// Nilai berasal dari prop `tileCache` (config geolevel.outdoor.*), bukan hardcode.

export function buildSwUrl(cfg) {
  const q = new URLSearchParams({
    max: String(cfg.max_mb),
    ttl: String(cfg.ttl_days),
    trim: String(cfg.trim_every),
  })
  return `/sw.js?${q.toString()}`
}

// Gagal mendaftar tidak boleh mengganggu halaman: cukup peringatan di console.
export async function registerTileCache(cfg) {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register(buildSwUrl(cfg), {
      scope: '/outdoor',
      updateViaCache: 'none',
    })
  } catch (e) {
    console.warn('Service Worker cache tile gagal didaftarkan:', e)
    return null
  }
}
