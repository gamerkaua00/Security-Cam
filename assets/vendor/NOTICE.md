# Bibliotecas de terceiros vendorizadas

- `peerjs.min.js` — PeerJS 1.5.5, licença MIT. Fonte: pacote npm `peerjs`.
- `qrcode.min.js` — QRCode.js 1.0.0, licença MIT. Fonte: pacote npm `qrcodejs`.
- `fontawesome-solid.css` — Font Awesome Free 6.4.0, subset só com os ícones
  sólidos usados no `index.html`, fonte embutida em data URI. Ícones CC BY 4.0,
  fonte SIL OFL 1.1, CSS MIT (Copyright Fonticons, Inc.). Fonte: pacote npm
  `@fortawesome/fontawesome-free@6.4.0`, subset gerado com fontTools. Ao usar
  um ícone novo, regenerar o subset incluindo o glifo (o teste acusa a falta).

Os arquivos são copiados dos pacotes fixados em `package.json` para o app não depender de CDN para sinalização WebRTC nem para gerar o QR localmente. Os ícones também não vêm de CDN: funcionam offline.
