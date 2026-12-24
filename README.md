# SecurityCam

Aplicativo web de câmera de segurança ponto a ponto, feito para rodar em um único `index.html`. Um aparelho transmite a câmera e outro assiste, conversa pelo intercomunicador, salva fotos, grava localmente e pode detectar movimento.

## Como usar

1. Abra a página em um endereço HTTPS (ou `localhost`) no aparelho que será a câmera. Câmera e microfone só funcionam em contexto seguro.
2. Em **TRANSMITIR**, escolha um ID e uma senha com pelo menos 6 caracteres. Prefira uma senha longa e única. Toque em **TRANSMITIR** e permita câmera e microfone.
3. No outro aparelho, abra a mesma página, escolha **ASSISTIR** e informe o ID completo mostrado/compartilhado pela câmera e a mesma senha.
4. Para convidar alguém, use o botão de compartilhar na tela da câmera. O QR code é gerado no próprio navegador.

> Quem tiver o link ou QR de compartilhamento terá acesso à câmera. Compartilhe somente com pessoas de confiança e troque a senha se o link vazar.

## Recursos

- Transmissão de vídeo e áudio via WebRTC/PeerJS.
- Intercomunicador: segure o botão de microfone no espectador para falar.
- Modo furtivo na câmera, com tela preta; toque duplo para sair.
- Foto do quadro atual salva no aparelho.
- Gravação local no espectador ou na câmera, com cronômetro, limite de 30 minutos/250 MB e download ao terminar. Nada é enviado para um servidor de gravação.
- Detecção de movimento no espectador: compara quadros reduzidos, vibra/avisa e grava automaticamente um clipe de 20 segundos.
- Reconexão automática, heartbeat para detectar conexões travadas e recuperação de trilhas de câmera/microfone quando o navegador as encerra.
- Terminais salvos no espectador. A senha só é salva se a opção **Salvar a senha neste aparelho** for marcada.

## Segurança

- A senha não é enviada ao conectar. A câmera envia um desafio aleatório e o espectador responde com um HMAC derivado da senha; uma resposta antiga não funciona em outra conexão.
- Chamadas de áudio/vídeo só são aceitas de espectadores já autenticados na câmera e, no espectador, somente da câmera escolhida.
- Tentativas erradas são limitadas e o bloqueio temporário continua mesmo se a página da câmera for recarregada.
- O link de compartilhamento usa o fragmento da URL (`#...`), que não é enviado ao servidor que hospeda a página. Depois de abrir o link, o app limpa a barra de endereço.
- Atualize a câmera e o espectador juntos: versões antigas que enviavam a senha diretamente não autenticam mais nesta versão.

## Limitações importantes

- A sinalização usa a nuvem pública do PeerJS. Em redes com NAT simétrico/CGNAT, o vídeo pode precisar de um servidor TURN.
- A configuração atual inclui um TURN público de demonstração (`openrelay`). Ele ajuda a conectar, mas não oferece garantia de disponibilidade, desempenho ou privacidade para uso sério. Para uso contínuo, configure um TURN próprio ou contratado e troque as credenciais em `ICE_SERVERS` no `index.html`.
- Se o navegador fechar a página, bloquear a câmera em segundo plano ou o sistema economizar bateria agressivamente, a transmissão pode cair. O Wake Lock ajuda a manter a tela ligada quando o navegador suporta.
- A detecção de movimento é simples e pode reagir a mudanças bruscas de luz, sombras ou câmera tremendo.
- Gravações ficam na memória até o download terminar; por isso há limites de tempo e tamanho.

## Desenvolvimento

Não há etapa de build. Sirva a pasta com qualquer servidor estático em HTTPS/`localhost` e abra `index.html`.

Exemplo local:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Para testar em outro aparelho na rede local, câmera/microfone normalmente exigem HTTPS válido.

## Créditos

Kauã Mazur dos Reis — suporte: `kmzsuportt1@gmail.com`.
