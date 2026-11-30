# Instalação do AzuraCast para a Rádio Web

Este guia prepara uma estação AzuraCast para testes no computador e posterior operação em um servidor permanente. O portal não instala nem hospeda o AzuraCast: ele exibe o endereço público da estação e a grade cadastrada.

## 1. Requisitos

- CPU x86_64/amd64 ou ARM64 compatível com Docker/Podman.
- Mínimo oficial: 2 GB de RAM e 20 GB de disco. É o mínimo para uma instalação funcional, sem folga.
- Internet estável, armazenamento persistente e equipamento ligado durante toda a transmissão.
- Para produção, prefira Linux Ubuntu/Debian LTS em servidor dedicado à rádio. O computador pessoal serve para teste; suspensão, reinicialização, internet residencial, CGNAT ou falta de energia interrompem a rádio.

## 2. Testar no computador pessoal

1. Instale e inicie o Docker Desktop (macOS/Windows) ou Docker Engine (Linux). Reserve pelo menos 2 GB de memória para o Docker; se o equipamento estiver apertado de memória, não prossiga.
2. Em um terminal, execute o instalador oficial:

```sh
mkdir -p "$HOME/azuracast"
cd "$HOME/azuracast"
curl -fsSL https://raw.githubusercontent.com/AzuraCast/AzuraCast/main/docker.sh -o docker.sh
chmod a+x docker.sh
./docker.sh install
```

3. Aguarde a instalação e abra `http://localhost` no navegador. Crie o administrador inicial e atualize a senha.
4. Crie uma estação. Em **Mídia**, envie arquivos de áudio e organize playlists; em **AutoDJ/Programação**, defina a rotação e horários.
5. Copie o endereço de transmissão público exibido pela estação. Para este teste, use-o no portal local; um portal HTTPS publicado pode bloquear endereços HTTP locais.
6. No AzuraCast, abra **Streamers/DJs** da estação, crie uma conta própria de DJ e copie servidor, porta, usuário, senha e mount name. Não use a senha de administrador.
7. A saída padrão de vídeo do OBS é para plataformas de vídeo e não deve ser configurada com os dados Icecast. Mantenha o OBS para a transmissão de vídeo e envie o áudio da mesa da sessão ao AzuraCast por um encoder de áudio, como o BUTT. No BUTT, adicione um servidor do tipo Icecast, preencha os dados copiados da conta DJ, selecione a entrada da mesa/mixagem da sessão e use o formato/bitrate permitido pela estação. Se o áudio vier do OBS, encaminhe a saída/monitor de áudio do OBS a um dispositivo de captura selecionável pelo encoder.
8. Teste: confira se o medidor de entrada do encoder se movimenta, conecte-o e valide a indicação de transmissão ao vivo no AzuraCast e o áudio no player público. Ao desconectar o encoder, confirme o retorno ao AutoDJ.

## 3. Preparar o servidor permanente

1. Use um servidor Linux limpo (Ubuntu/Debian LTS), com acesso administrativo, IP público estável, DNS apontando para ele, disco persistente e cópia de segurança.
2. Reserve pelo menos 2 GB de RAM e 20 GB de disco para o AzuraCast; mantenha espaço extra para as mídias e backups. A carga de ouvintes aumenta principalmente a banda de saída.
3. Siga o instalador Docker oficial do AzuraCast. Em rede/firewall, publique apenas as portas necessárias: 80/443 para interface e proxy de áudio e a porta de entrada do encoder mostrada na página de conexão da estação. Não abra a faixa inteira de portas sem necessidade.
4. Configure HTTPS para um subdomínio da rádio e confirme que player, API e stream funcionam externamente. O certificado e o DNS precisam estar válidos antes de inserir URLs no portal.
5. Configure backup dos dados e mídia, atualizações de segurança, monitoramento de disco e reinício automático após queda. Evite expor o painel administrativo sem HTTPS.
6. Na aba **Estação e transmissão** do portal, informe nome, identificador da estação, URL HTTPS do AzuraCast e URL HTTPS do stream. Salve e valide o player público.
7. Configure o encoder de áudio da estação no computador de transmissão. O OBS segue responsável pelo vídeo; faça um teste ao vivo e confirme retorno ao AutoDJ.

## Limites da integração atual

- A programação cadastrada no portal é apresentada ao público; ela ainda não cria nem altera automaticamente playlists/horários do AutoDJ. Cadastre a programação sonora também no AzuraCast.
- O portal consulta o estado “now playing” da API pública do AzuraCast. A instalação precisa permitir essa consulta pelo navegador (CORS, quando aplicável).
- Nunca salve senha do administrador, chave da API ou senha do encoder no documento público de configuração do portal.
- AzuraCast é gratuito, mas servidor, energia, internet, domínio, armazenamento e tráfego podem gerar custos. Antes de produção, dimensione a banda com a quantidade de ouvintes esperada.

## Referências oficiais

- [Requisitos do sistema](https://www.azuracast.com/docs/getting-started/requirements/)
- [Instalação com Docker](https://www.azuracast.com/docs/getting-started/installation/docker/)
- [Configuração de SSL](https://www.azuracast.com/docs/administration/ssl-and-lets-encrypt/)
- [Software de transmissão (encoder/DJ)](https://www.azuracast.com/docs/user-guide/streaming-software/)
