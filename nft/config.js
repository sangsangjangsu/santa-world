// 산타월드 NFT 설정
// - 지금은 테스트넷(Base Sepolia)이라 진짜 돈이 오가지 않아요.
// - 관리 페이지(/nft/admin/)에서 계약을 올린 뒤, 나온 계약 주소를 contract 에 넣어 주세요.
//   (넣기 전에도 계약을 올린 그 브라우저에서는 바로 써 볼 수 있어요)
window.SANTA_NFT_CONFIG = {
  network: {
    chainId: 84532,
    name: 'Base Sepolia (테스트넷)',
    rpc: 'https://sepolia.base.org',
    explorer: 'https://sepolia.basescan.org',
    currency: 'ETH',
    testnet: true,
    faucet: 'https://docs.base.org/base-chain/tools/network-faucets'
  },
  contract: '',
  // 공식 상품 NFT 정보 파일 주소 앞부분 (계약을 올릴 때 넣는 값)
  metaBase: 'https://santa-world.vercel.app/api/nft-meta?id='
};
