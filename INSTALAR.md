# Instalar o Visto! na sua conta

Você precisa de uma conta Google (a sua ou a da escola). Nada é
instalado em servidor de terceiros: o Visto! mora numa planilha da sua
conta, e as notas das suas turmas ficam nela — cada professor/escola é
dono dos próprios dados.

## Antes de começar: os três endereços

1. **Endereço `/copy`** (da planilha-modelo): instala uma cópia própria
   na sua conta. É o link de instalação.
2. **Endereço `/exec`** (do aplicativo implantado): abre o Visto! de
   quem já instalou. É de uso pessoal/interno — o Visto! não tem login
   próprio, então **nunca divulgue o seu `/exec` nem o passe como link
   de instalação para outra pessoa**. Quem quiser instalar começa pelo
   `/copy` da planilha-modelo e ganha a cópia dela.
3. **Repositório** (onde você está lendo isto): guarda o kit — código e
   roteiro. Ver a tela do repositório está correto; a instalação
   acontece na sua conta, seguindo os passos abaixo.

Trocar `/exec` por `/copy` (ou o contrário) não converte um endereço no
outro — só quebra o link.

## Qual porta seguir?

Na primeira abertura, o Visto! pede a escolha em **Turmas**. Os dois
caminhos usam a mesma instalação; muda só de onde vêm as turmas.

| | Escola com Base Comum | Uso individual, sem Base Comum |
|---|---|---|
| Turmas e estudantes | Lidos da Base Comum Escolar, com prévia e caixas de seleção antes de importar | Você cria as turmas e cola a lista de assinatura (matrícula + nome) |
| Timbre da escola | Vem da base (subtítulo, endereço, logo) na leitura | Informado por você uma vez; logo em Configurações |
| Custo honesto | Exige a escola ter a Base Comum instalada e cadastrada | Cadastro próprio, repetido se usar outros módulos |
| Depois | Reler a base atualiza sem duplicar | Pode conectar à Base Comum depois, sem perder o preenchido: turmas avulsas e importadas convivem |

Nos dois caminhos, atividades, sinais, componentes, notas e relatórios
moram na planilha do Visto!. A leitura da Base Comum é somente leitura:
o Visto! nunca escreve nela e não lê atipia, laudo ou CID.

## ⚠ Alerta antes de autorizar o Google

Durante a instalação, o Google vai pedir autorização. Saiba antes o que
vai aparecer:

- **Escolha da conta**: use a conta dona da cópia da planilha. A cópia,
  o aplicativo e todos os dados ficam nessa conta — nada vai para o
  projeto nem para terceiros.
- **Aviso de aplicativo não verificado**: como o código é colado por
  você, o Google pode mostrar “O Google não verificou este app”. O
  caminho é **Avançado → Acessar (nome do projeto)**. Só prossiga se
  você colou o código deste kit, sem alterações de origem desconhecida.
- **Permissões pedidas**: acesso à planilha da cópia (para ler e gravar
  turmas, sinais e notas) e, no caminho pela Base Comum, leitura da
  planilha da base que você indicar. É isso que faz o aplicativo
  funcionar; sem autorizar, ele não abre.
- **Conta institucional pode ser bloqueada**: contas de escola/rede
  administradas podem impedir cópia, implantação ou autorização por
  regra do administrador. Isso é regra da conta, não erro seu. As
  saídas são pedir a liberação ao administrador da rede ou instalar
  numa conta pessoal sua, ciente de que os dados moram nela.

## 1. Copie a planilha-modelo

Abra o link de cópia e clique em **Fazer uma cópia**:

> https://docs.google.com/spreadsheets/d/1IB6iSEaKenAZYaaLAVa8t-z94g2taIxIyGI8u2UOeDc/copy

A cópia nasce só com a estrutura do Visto! — nenhuma turma, nenhum
estudante. Renomeie para algo como **Visto! — seu nome** ou
**Caderneta de Avaliação Contínua** e guarde numa pasta sua no Drive.
Trabalhe sempre na **sua cópia** — nunca na planilha-modelo.

## 2. Cole o backend e a tela no Apps Script da cópia

1. Na planilha copiada, abra **Extensões → Apps Script**.
2. No arquivo de código **Código.gs**, apague todo o conteúdo e cole
   todo o conteúdo de [`backend/Codigo.gs`](backend/Codigo.gs). Salve.
3. Crie um arquivo HTML chamado exatamente **Caderneta** (menu
   **+ → HTML**; se já existir um arquivo `Caderneta`, use ele), apague
   o conteúdo de exemplo e cole todo o conteúdo de
   [`frontend/Caderneta.html`](frontend/Caderneta.html). Salve.

> **Não troque os arquivos.** O backend começa com `/**` e vai no
> **Código.gs**; a tela começa com `<!DOCTYPE html>` e vai no arquivo
> HTML **Caderneta**. Colar a tela no Código.gs produz o erro
> `SyntaxError: Unexpected token '<', linha: 1` — é só desfazer a troca,
> nenhum dado se perde.

O nome precisa ser exatamente **Caderneta**: é o arquivo que o backend
abre. Backend e tela formam um par — não misture arquivos de versões
diferentes.

## 3. Implante como aplicativo da web

1. No Apps Script, clique em **Implantar → Nova implantação**.
2. Tipo: **Aplicativo da web**.
3. Executar como: **Eu** (a conta dona da planilha).
4. Quem pode acessar: o **mais restrito que a sua rotina permitir**
   (só você, ou o domínio da escola quando a conta oferece). “Qualquer
   pessoa com o link” significa que qualquer pessoa que receba o
   endereço abre as suas notas, porque o Visto! não tem login próprio.
5. Clique em **Implantar**, autorize quando o Google pedir (veja o
   alerta acima) e copie o endereço terminado em **`/exec`** — é o seu
   link de uso diário. Guarde-o para si; ele **não** é link de
   instalação para outras pessoas.

> Ao atualizar o código depois, salvar não basta: use
> **Implantar → Gerenciar implantações → editar (lápis) → Versão: Nova
> versão → Implantar**. O endereço `/exec` continua o mesmo. Cópias já
> instaladas **não se atualizam sozinhas**: cada atualização futura
> exige colar o novo par de arquivos e reimplantar em nova versão.

## 4. Primeira abertura: escolha a porta

Abra o seu endereço `/exec`. Sem turma nenhuma, o Visto! abre em
**Turmas**, nas duas portas:

- **Minha escola tem Base Comum**: cole o endereço (ou o ID) da
  planilha da Base Comum, clique em **Ler da Base Comum**, confira a
  prévia e marque as suas alocações (turma · disciplina). Nada entra
  antes da sua confirmação, e reler depois não duplica.
- **Uso individual, sem Base Comum**: informe escola, município/UF,
  seu nome e ano letivo uma vez; crie a turma (nome, disciplina, nível
  fundamental/médio e se é turma concluinte — 9º ano ou 3ª série); cole
  a lista de assinatura com matrícula e nome, confira a prévia
  (novo, duplicado, já existe) e confirme só os marcados.

Depois disso, o Visto! abre direto em **Aula**. O menu é um só:
**Aula · Atividades · Notas · Ano · Relatórios**, com **Turmas** e
**Configurações** separados. A barra de turma/período e o botão
**Salvar agora** ficam sempre à vista.

## 5. Confira as regras da sua rede

Em **Configurações**, leia o resumo das regras. O padrão é a SEEC RN —
4 bimestres, média de aprovação 6,0, recuperação ≥ 5,0, corte 2,5 e
Avaliação Especial ligada. Se a sua rede é outra (trimestres, média
7,0, pesos por período, sem prova especial), clique em **Editar
regras**, ajuste uma vez e salve: tela Ano e relatórios passam a usar a
regra escolhida. Na mesma tela, em **Editar logo**, envie o logo da
escola para o timbre dos relatórios, se ele não veio da Base Comum.

## Teste curto de conferência

Faça nesta ordem e confira cada item:

1. No topo, ao lado de “Visto!”, aparece o selo
   **“distribuição · passo 3 · ajuste 1”** — é a prova de qual cópia
   abriu. Com turma configurada, a abertura cai direto em **Aula**.
2. Em **Turmas**, as duas portas aparecem em cartões e cada uma abre só
   o seu painel. Em **Configurações**, o resumo das regras está legível
   sem nenhum campo aberto.
3. Role **Configurações** até o fim: aparece o aviso discreto de
   colaboração do Escola em Módulos, com link para a página do projeto.
4. Marque um sinal em **Aula** e clique em **Salvar agora**; recarregue
   a página: o sinal continua lá, sem duplicar.
5. Em **Relatórios**, abra a prévia da ficha do período: timbre no
   lugar, preto e branco — e **sem** o aviso de colaboração, que nunca
   entra em impressos nem em tela de estudante.
