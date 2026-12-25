# Testes manuais — SecurityCam

A varredura automática (`npm test`) cobre estrutura, ID/link, versão e
regressões de código. Os itens abaixo só dá para confirmar com aparelhos
reais; marque ao testar e anote aparelho/versão.

## Exige dois aparelhos (câmera + espectador)

- [ ] Transmitir num aparelho e assistir no outro com ID completo, link e QR.
- [ ] Senha errada: espectador para na hora com aviso (sem loop de reconexão).
- [ ] 8 senhas erradas em 2 min: câmera bloqueia por 5 min, mesmo recarregando.
- [ ] Intercomunicador: segurar para falar, soltar, e o microfone fechar
      também quando a conexão cai no meio da fala.
- [ ] Trocar câmera (frente/trás) com espectador conectado, inclusive
      negando o microfone (deve trocar só o vídeo e manter o áudio).
- [ ] Negar só o microfone ou só a câmera ao transmitir (fallback só-vídeo
      ou só-áudio) e o espectador receber o que sobrou.
- [ ] Foto e gravação no espectador e na câmera; abrir o arquivo salvo.
- [ ] Detecção de movimento: alerta, vibração e clipe automático de 20 s.
- [ ] Modo furtivo: aviso aparece antes da tela preta; toque duplo sai.
- [ ] Dois espectadores ao mesmo tempo e contador de espectadores.
- [ ] Queda de Wi-Fi/4G e reconexão automática dos dois lados.
- [ ] Redes diferentes (4G x Wi-Fi/CGNAT): depende do TURN público de
      demonstração; se falhar, é limitação conhecida, não regressão.

## Exige PC (Windows/Electron)

- [ ] EXE portable abre, pede câmera/microfone e transmite/assiste.
- [ ] Salvar foto/gravação pelo diálogo de download do Windows.
- [ ] Janela pequena (mínimo 420x640) e maximizada sem botões cortados.
- [ ] Link de compartilhamento aberto no navegador do PC já preenchido.

## Exige um aparelho só

- [ ] Layout em retrato, paisagem e tela estreita (botões não cortam).
- [ ] Créditos mostram a versão instalada; ícone na tela inicial.
- [ ] APK novo instala por cima do anterior mantendo os dados
      (mesma assinatura KMZ e versionCode maior).
