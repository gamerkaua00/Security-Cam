# SecurityCam

Aplicativo web de câmera de segurança ponto a ponto, feito para rodar em um único `index.html`. Um aparelho transmite a câmera e outro assiste, conversa pelo intercomunicador, salva fotos, grava localmente e pode detectar movimento.

## Como usar

1. Abra a página em um endereço HTTPS (ou `localhost`) no aparelho que será a câmera. Câmera e microfone só funcionam em contexto seguro.
2. Em **TRANSMITIR**, escolha um ID e uma senha com pelo menos 6 caracteres. Prefira uma senha longa e única. Toque em **TRANSMITIR** e permita câmera e microfone.
3. No outro aparelho, abra a mesma página, escolha **ASSISTIR** e informe o ID completo mostrado/compartilhado pela câmera e a mesma senha.
4. Para convidar alguém, use o botão de compartilhar na tela da câmera. O QR code é gerado no próprio navegador. Na versão web ele abre o app preenchido; no APK/EXE, como o endereço interno é local, o QR/cópia mostram o ID completo e a senha para preencher manualmente no outro aparelho.

> Quem tiver o link ou QR de compartilhamento terá acesso à câmera. Compartilhe somente com pessoas de confiança e troque a senha se o link vazar.

## Recursos

- Transmissão de vídeo e áudio via WebRTC/PeerJS.
- Intercomunicador: segure o botão de microfone no espectador para falar.
- Modo furtivo na câmera, com tela preta; toque duplo para sair.
- Foto do quadro atual salva no aparelho.
- Gravação local no espectador ou na câmera, com cronômetro, limite de 30 minutos/250 MB e download ao terminar. Nada é enviado para um servidor de gravação.
- Detecção de movimento no espectador: compara quadros reduzidos, vibra/avisa e grava automaticamente um clipe de 20 segundos. A sensibilidade (baixa/média/alta) fica salva no aparelho.
- Reconexão automática, heartbeat para detectar conexões travadas e recuperação de trilhas de câmera/microfone quando o navegador as encerra.
- Terminais salvos no espectador. A senha só é salva se a opção **Salvar a senha neste aparelho** for marcada.
- Indicador de qualidade da conexão (boa/instável/fraca, com latência/perda quando o WebRTC informa).
- Histórico local de eventos recentes (conexão, movimento, gravação e tentativas com senha errada), sem salvar imagens; pode ser limpo no painel do relógio.
- Mensagens específicas quando câmera/microfone são negados, não existem ou já estão em uso. Se só um dos dois for negado, a câmera tenta transmitir só com o outro (só vídeo ou só áudio).

## Segurança

- A senha não é enviada ao conectar. A câmera envia um desafio aleatório e o espectador responde com um HMAC derivado da senha; uma resposta antiga não funciona em outra conexão.
- Chamadas de áudio/vídeo só são aceitas de espectadores já autenticados na câmera e, no espectador, somente da câmera escolhida.
- Senha errada encerra a tentativa na hora (o espectador não fica em loop). Tentativas erradas são limitadas e o bloqueio temporário continua mesmo se a página da câmera for recarregada.
- O link de compartilhamento usa o fragmento da URL (`#...`), que não é enviado ao servidor que hospeda a página. Depois de abrir o link, o app limpa a barra de endereço.
- Atualize a câmera e o espectador juntos: versões antigas que enviavam a senha diretamente não autenticam mais nesta versão.

## Limitações importantes

- A sinalização usa a nuvem pública do PeerJS. Em redes com NAT simétrico/CGNAT, o vídeo pode precisar de um servidor TURN.
- A configuração atual inclui um TURN público de demonstração (`openrelay`). Ele ajuda a conectar, mas não oferece garantia de disponibilidade, desempenho ou privacidade para uso sério. Para uso contínuo, configure um TURN próprio ou contratado e troque as credenciais em `ICE_SERVERS` no `index.html`.
- Se o navegador fechar a página, bloquear a câmera em segundo plano ou o sistema economizar bateria agressivamente, a transmissão pode cair. O Wake Lock ajuda a manter a tela ligada quando o navegador suporta.
- A detecção de movimento é simples e pode reagir a mudanças bruscas de luz, sombras ou câmera tremendo.
- Gravações ficam na memória até o download/compartilhamento terminar; por isso há limites de tempo e tamanho. No APK, o salvamento usa a folha de compartilhamento do Android quando disponível; confirme no aparelho onde o arquivo ficou.
- O modo furtivo apenas apaga a tela do app: ele não transforma o aparelho em câmera oculta em segundo plano. Se o Android/Windows suspender o app, a transmissão pode cair.

## Desenvolvimento

Não há etapa de build. Sirva a pasta com qualquer servidor estático em HTTPS/`localhost` e abra `index.html`.

Exemplo local:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Para testar em outro aparelho na rede local, câmera/microfone normalmente exigem HTTPS válido.

## Créditos

© 2026 Kauã Mazur dos Reis / KMZ. Todos os direitos reservados — suporte: `kmzsuportt1@gmail.com`.

## Aplicativos Android e Windows

Além da versão web, o mesmo `index.html` é empacotado como:

- **Android (APK)** com Capacitor — o celular pode ser câmera ou espectador.
- **Windows (EXE portable x64)** com Electron — o PC pode ser câmera ou espectador.

A fonte continua única: alterar `index.html`/`assets/` e gerar uma nova versão atualiza web, APK e EXE com o mesmo sistema (autenticação por desafio, QR local, intercomunicador, detecção de movimento e gravação local).

### Baixar

- **Releases:** quando uma tag `v*` é publicada, o GitHub Actions anexa `SecurityCam-android.apk` (assinado com a chave KMZ quando a release é disparada manualmente com `publish_release=true`) e `SecurityCam-<versão>-windows-x64.exe` à release dessa tag.
- **Artefatos do Actions:** em cada push na `main`, os arquivos ficam em **Actions → Build APK e EXE → execução → Artifacts** por 30 dias.

### Instalar

- **Android:** baixe o APK, permita instalar de fontes desconhecidas para o app que abrir o arquivo e confirme a instalação. Na primeira transmissão/conversa, permita **câmera** e **microfone**. O APK de release é assinado com a chave fixa KMZ e o `versionCode` cresce a cada build, então atualiza por cima mantendo os dados. **Transição:** quem tinha o APK debug antigo precisa desinstalar **uma última vez** (a assinatura debug mudava a cada build no CI); depois disso, não precisa desinstalar nas próximas atualizações assinadas. Artefatos de push comum continuam debug, só para teste rápido.
- **Windows:** baixe e execute o EXE portable; não precisa instalar. Como ele **não tem assinatura digital paga**, o SmartScreen pode avisar na primeira abertura — use **Mais informações → Executar assim mesmo** somente se o arquivo veio deste repositório. Permita câmera/microfone quando o Windows/Electron pedir.

### Atualizar futuramente

1. Altere `index.html` (e `assets/`, se preciso). Se mudar classes do Tailwind, rode `npm run build:css` e versione `assets/tailwind.css`.
2. Suba o número em `package.json` (`version`).
3. Faça push na `main` para gerar artefatos de teste (debug), ou dispare **Actions → Build APK e EXE → Run workflow** com `publish_release=true` para publicar release com APK assinado KMZ + EXE. Isso exige os secrets `KMZ_KEYSTORE_BASE64`, `KMZ_KEYSTORE_PASSWORD`, `KMZ_KEY_ALIAS` e `KMZ_KEY_PASSWORD` cadastrados no repositório; sem eles a release falha de propósito, sem gerar APK com assinatura trocada.
4. Atualize câmera e espectador juntos quando houver mudança de protocolo/autenticação.

### Build local (opcional)

Requer Node 22+. Android também requer JDK 21 e Android SDK API 36.

```bash
npm ci
npm test
npm run android:apk   # gera android/app/build/outputs/apk/debug/app-debug.apk
npm run windows:exe   # em Windows; gera dist/SecurityCam-<versão>-windows-x64.exe
```

O projeto `android/` é gerado pelo Capacitor no build e não é versionado; permissões e ícones são aplicados por `scripts/prepare-android.mjs`.

### Dependências locais (sem CDN)

PeerJS e QRCode.js estão vendorizados em `assets/vendor/`, o CSS do Tailwind é compilado para `assets/tailwind.css` e os ícones Font Awesome usados estão num subset local (`assets/vendor/fontawesome-solid.css`, fonte embutida). Sinalização/QR/layout/ícones não dependem de CDN e funcionam offline; a transmissão em si ainda exige internet para sinalização PeerJS/TURN.
