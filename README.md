# Visto!

Caderneta de avaliação contínua do professor: a ficha de papel de marcar
atividade por atividade, com visto de caneta, vira uma aplicação na
planilha do próprio professor — sinais, média do período, acompanhamento
do ano, recuperação e relatórios prontos para imprimir, sem somar na
calculadora no fim do bimestre.

O Visto! faz parte do **Escola em Módulos**, um conjunto de ferramentas
de rotinas escolares que compartilham uma base comum de cadastros:
elaborado por professores, para professores e escolas públicas.
Conheça o projeto em [escolaemmodulos.com.br](https://escolaemmodulos.com.br/).

## Para quem é

Professores da educação básica que acompanham a avaliação contínua
atividade a atividade — presença, entrega, participação — e querem a
média do período e a situação do ano saindo do mesmo registro, em vez de
refazer a conta turma por turma a cada fechamento.

## Demonstração

Quer conhecer antes de instalar? Abra a
**[demonstração do Visto!](https://andreilsongeo.github.io/visto/)**:
ela roda direto no navegador com uma turma fictícia de exemplo —
sinais, componentes, ano, recuperação, Avaliação Especial e
relatórios funcionando. Nada é salvo em servidor: fechar a página
apaga o que foi mexido, e os botões de baixar/abrir backup JSON
guardam e retomam o trabalho no seu próprio arquivo. Para uso de
verdade, com os dados guardados na conta da escola, o caminho é a
edição planilha do [INSTALAR.md](INSTALAR.md).

## Como funciona

O menu segue os momentos do trabalho: **Aula · Atividades · Notas ·
Ano · Relatórios**, com **Turmas** e **Configurações** separados.

- **Aula**: presença do dia, atividade atual, sinal de cada estudante e
  sorteio de grupos ou de um estudante entre os presentes, sem repetir.
- **Atividades**: cada atividade identificada pelo visto (página,
  capítulo, tarefa) recebe um sinal — `++` tudo feito, `+-` parcial,
  `-+` menos da metade, `--` não entregue. Os sinais somam 10,0
  divididos igualmente entre as atividades do período: é o componente
  **ATVS**.
- **Notas**: componentes do período com o mesmo peso (no fundamental,
  ATVS, trabalhos e avaliação final; no médio, mais o componente
  composto simulado/redação), podendo adicionar ou desligar componentes
  conforme o bimestre. Ponto extra com motivo soma depois da média, sem
  passar de 10,0. Checkboxes aplicam nota ou extra a vários estudantes
  de uma vez — menos digitação, mais cliques.
- **Ano**: meta anual, quanto falta e quanto cada estudante precisa,
  com recuperação e, para turmas concluintes (9º ano e 3ª série), a
  etapa de **Avaliação Especial** após a recuperação, com recálculo só
  quando a nota especial supera a do exame final.
- **Relatórios** em preto e branco, com timbre da escola e prévia em
  outra aba antes de imprimir: ficha do período no modelo da ficha de
  papel, ficha anual, lista de assinatura, grupos de trabalho para o
  mural, mapa de notas e listas de aprovados, recuperação e convocados
  para a Avaliação Especial — com retrato/paisagem e “caber em uma
  página” respeitando um piso de legibilidade.

## Dois caminhos de uso

- **Escola com Base Comum** (recomendado para quem usa os módulos):
  turmas, disciplinas, estudantes, períodos e timbre são lidos da Base
  Comum Escolar, com prévia conferível e caixas de seleção antes de
  importar. O Visto! lê sem escrever na base e não lê atipia, laudo ou
  CID. Reler atualiza sem duplicar.
- **Professor avulso, sem Base Comum**: quem usa isoladamente porque a
  escola não adotou a base informa escola e professor uma vez, cria as
  turmas e cola a lista de assinatura (matrícula + nome) com prévia que
  classifica novo, duplicado e já existente — recolar não duplica.
  Turmas avulsas e importadas convivem, e conectar à Base Comum depois
  não apaga o que já foi preenchido.

## Regras da rede configuráveis

O padrão é a realidade da **SEEC RN**: 4 bimestres, média de aprovação
6,0 (meta de 24 pontos), recuperação por (média anual × 2 + prova) ÷ 3
≥ 5,0, corte de 2,5 sem recuperação e Avaliação Especial para
concluintes. Outra rede ajusta uma vez em **Configurações** — 2
semestres, 3 trimestres ou 4 bimestres com nomes próprios, média de
aprovação, fórmula e corte da recuperação, peso por período (por
exemplo, avaliações com pesos 2, 3 e 4) e a etapa especial ligada ou
desligada — e tela Ano e relatórios passam a usar a regra escolhida.
Quem usa o padrão não preenche nada: as configurações mostram primeiro
um resumo legível, e os campos só aparecem atrás de “Editar”.

## Privacidade e propriedade dos dados

- **Cada professor/escola copia e é dono dos dados.** A aplicação roda
  numa planilha Google da conta de quem instala, com Apps Script nessa
  mesma conta. Não há servidor central nem cadastro em serviço de
  terceiros, e o projeto não arquiva dados de ninguém.
- A leitura da Base Comum é somente leitura, e dados restritos de apoio
  ao estudante nunca entram na caderneta nem nos impressos.
- O Visto! não tem login próprio: quem abre o endereço do aplicativo
  enxerga as notas daquela cópia. Por isso esse endereço é de uso
  pessoal/interno — nunca deve ser divulgado — e a implantação deve
  ficar o mais restrita que a conta permitir.
- Este repositório contém apenas o código e as instruções — **nenhum
  dado real de escola, professor ou estudante**.

## Como instalar

Veja [INSTALAR.md](INSTALAR.md): copiar a planilha-modelo para a
própria conta, colar backend e tela no Apps Script da cópia, implantar
como aplicativo da web e, na primeira abertura, escolher a porta —
Base Comum ou uso individual. O repositório guarda o kit e o roteiro;
a instalação acontece na conta de quem vai usar.
