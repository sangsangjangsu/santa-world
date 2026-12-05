// 공식 상품 NFT 정보 파일 (OpenSea 등 지갑·마켓이 읽는 JSON)
// 주소: /api/nft-meta?id=3.json  → 굿즈 3번 / ?id=1000.json → 드로잉 전시장 1000번
// 굿즈는 nft/items.json, 드로잉은 gallery/artworks.json 을 읽어서 만들어요. 새 작품을 올리면 자동으로 반영돼요.
module.exports = async (req, res) => {
  const id = parseInt(String((req.query && req.query.id) || '').replace(/\.json$/, ''), 10);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = `https://${host}`;
  const abs = u => (!u ? undefined : /^(https?:|ipfs:|data:)/.test(u) ? u : `${origin}/${u.replace(/^\//, '')}`);
  const j = async p => { try { const r = await fetch(`${origin}/${p}`); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  if (!Number.isFinite(id) || id < 0) { res.status(400).json({ error: 'id' }); return; }
  let it = null, kind = 'goods';
  if (id < 1000) { const d = await j('nft/items.json'); it = d && d.items.find(x => x.id === id); }
  else { const d = await j('gallery/artworks.json'); it = d && (d.artworks || []).find(x => x.id === id); kind = 'drawing'; }
  if (!it) { res.status(404).json({ error: 'not found' }); return; }
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).json({
    name: it.title,
    description: (it.desc || '') + (kind === 'goods' ? ' · 산타월드 굿즈 NFT. 가진 사람은 산타월드 안에서 3D 파일(.glb)과 이미지를 받을 수 있어요.' : ' · 산타월드 드로잉 전시장 작품 NFT.'),
    image: abs(it.image),
    animation_url: abs(it.glb),
    external_url: `${origin}/`,
    attributes: [{ trait_type: 'kind', value: kind === 'goods' ? 'Goods' : 'Drawing' }].concat(it.artist ? [{ trait_type: 'artist', value: it.artist }] : []),
    properties: { files: [it.glb && { uri: abs(it.glb), type: 'model/gltf-binary' }, it.image && { uri: abs(it.image), type: 'image/jpeg' }].filter(Boolean) }
  });
};
