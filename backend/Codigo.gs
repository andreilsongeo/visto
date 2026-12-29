/**
 * VISTO! — caderneta de avaliação contínua
 * Backend do passo 3: modo avulso (professor sem Base Comum), regras da
 * rede configuráveis (períodos, médias, recuperação, pesos por período)
 * e Avaliação Especial de concluintes (Portaria-SEI nº 356/2019, art. 16),
 * sobre o passo 2 ajuste 4. Migração aditiva: colunas novas no fim das
 * abas e configuração com os padrões atuais da SEEC RN; dados existentes
 * ficam intactos.
 *
 * Este arquivo vai no projeto Apps Script VINCULADO à planilha
 * "Caderneta de Avaliação Contínua" (a planilha do módulo), no arquivo
 * Código.gs. A tela vai num arquivo HTML chamado exatamente "Caderneta"
 * (o nome do arquivo no projeto não muda).
 *
 * O que ele faz:
 * - Lê a Base Comum Escolar SEM escrever nela: escola e timbre (subtítulo,
 *   endereço, município/UF e logo), ano letivo, períodos,
 *   turmas/disciplinas/professores pela matriz e estudantes por turma.
 * - Nunca lê a aba Apoio_Estudante: atipia, laudo e CID não entram na caderneta.
 * - Guarda nesta planilha (a do módulo): turmas/alocações/estudantes
 *   importados, atividades, sinais, componentes, notas, extras e fechamento.
 * - Reler a base atualiza sem duplicar e sem apagar o que só existe aqui.
 */

var VERSAO_MODULO = 'passo 3';
var NOME_TELA = 'Caderneta';

var ABAS_MODULO = {
  Instrucoes: ['item', 'descricao'],
  Configuracao: ['chave', 'valor', 'descricao'],
  Turmas_Importadas: ['id_turma_base', 'nome_turma', 'etapa', 'serie_ano', 'turno', 'ano_letivo', 'status', 'importado_em', 'origem', 'concluinte'],
  Alocacoes: ['id_alocacao_base', 'id_turma_base', 'nome_turma', 'id_disciplina_base', 'nome_disciplina', 'id_professor_base', 'nome_professor', 'aulas_semanais', 'selecionada', 'status', 'importado_em', 'origem', 'nivel'],
  Estudantes: ['chave_estudante', 'id_pessoa_base', 'id_matricula_base', 'numero_matricula', 'nome_completo', 'id_turma_base', 'situacao', 'status', 'importado_em', 'origem'],
  Periodos: ['id_periodo', 'nome_periodo', 'ordem', 'tipo_periodo', 'ano_letivo', 'origem', 'status', 'peso'],
  Atividades: ['id_atividade', 'id_alocacao_base', 'id_periodo', 'rotulo', 'ordem', 'status', 'criado_em', 'atualizado_em'],
  Sinais: ['id_sinal', 'chave_estudante', 'id_atividade', 'sinal', 'atualizado_em'],
  Componentes: ['id_componente', 'id_alocacao_base', 'id_periodo', 'nome', 'tipo', 'ativo', 'ordem', 'atualizado_em'],
  Notas: ['id_nota', 'chave_estudante', 'id_componente', 'campo', 'valor', 'atualizado_em'],
  Extras: ['id_extra', 'chave_estudante', 'id_alocacao_base', 'id_periodo', 'valor', 'motivo', 'atualizado_em'],
  Fechamento: ['id_fechamento', 'chave_estudante', 'id_alocacao_base', 'id_periodo', 'media_bimestre', 'origem_media', 'prova_recuperacao', 'atualizado_em', 'prova_especial']
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile(NOME_TELA)
    .setTitle('Visto! — caderneta de avaliação contínua')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------------- utilidades de planilha ---------------- */

function planilhaModulo_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function garantirAbas_() {
  var ss = planilhaModulo_();
  Object.keys(ABAS_MODULO).forEach(function (nome) {
    var sh = ss.getSheetByName(nome);
    if (!sh) {
      sh = ss.insertSheet(nome);
      sh.getRange(1, 1, 1, ABAS_MODULO[nome].length).setValues([ABAS_MODULO[nome]]);
    } else {
      // Migração aditiva do passo 3: colunas novas entram no fim do
      // cabeçalho existente, sem tocar nas linhas já gravadas.
      var cabecalhos = ABAS_MODULO[nome];
      var atuais = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
        .map(function (c) { return texto_(c); });
      cabecalhos.forEach(function (cab) {
        if (atuais.indexOf(cab) === -1) {
          sh.getRange(1, atuais.length + 1).setValue(cab);
          atuais.push(cab);
        }
      });
    }
  });
  return ss;
}

function texto_(valor) {
  return valor === null || valor === undefined ? '' : String(valor).trim();
}

function agora_() {
  return Utilities.formatDate(new Date(), 'America/Fortaleza', 'yyyy-MM-dd HH:mm:ss');
}

/** Lê uma aba como lista de objetos usando a primeira linha como cabeçalho. */
function lerObjetos_(ss, nomeAba) {
  var sh = ss.getSheetByName(nomeAba);
  if (!sh) return { cabecalhos: [], linhas: [] };
  var valores = sh.getDataRange().getValues();
  if (!valores.length) return { cabecalhos: [], linhas: [] };
  var cabecalhos = valores[0].map(function (c) { return texto_(c); });
  var linhas = [];
  for (var i = 1; i < valores.length; i++) {
    var obj = { _linha: i + 1 };
    var vazia = true;
    cabecalhos.forEach(function (cab, j) {
      obj[cab] = valores[i][j];
      if (texto_(valores[i][j]) !== '') vazia = false;
    });
    if (!vazia) linhas.push(obj);
  }
  return { cabecalhos: cabecalhos, linhas: linhas };
}

function linhaComoArray_(cabecalhos, obj) {
  return cabecalhos.map(function (cab) {
    var v = obj[cab];
    return v === null || v === undefined ? '' : v;
  });
}

/**
 * Insere ou atualiza linhas pela chave, escrevendo só o que mudou.
 * chavesParaApagar: lista de chaves cujas linhas devem sair da aba.
 * Devolve {inseridas, atualizadas, apagadas, inalteradas}.
 */
function gravarPorChave_(nomeAba, campoChave, novasLinhas, chavesParaApagar) {
  var ss = garantirAbas_();
  var sh = ss.getSheetByName(nomeAba);
  var cabecalhos = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
    .map(function (c) { return texto_(c); }).filter(function (c) { return c; });
  if (!cabecalhos.length) cabecalhos = ABAS_MODULO[nomeAba];
  var existentes = lerObjetos_(ss, nomeAba).linhas;
  var porChave = {};
  existentes.forEach(function (linha) { porChave[texto_(linha[campoChave])] = linha; });

  var resultado = { inseridas: 0, atualizadas: 0, apagadas: 0, inalteradas: 0 };
  var paraAcrescentar = [];

  (novasLinhas || []).forEach(function (nova) {
    var chave = texto_(nova[campoChave]);
    if (!chave) return;
    var atual = porChave[chave];
    if (!atual) {
      paraAcrescentar.push(linhaComoArray_(cabecalhos, nova));
      porChave[chave] = nova;
      resultado.inseridas++;
      return;
    }
    var mudou = cabecalhos.some(function (cab) {
      if (cab === 'atualizado_em' || cab === 'importado_em') return false;
      return texto_(atual[cab]) !== texto_(nova[cab]);
    });
    if (mudou) {
      sh.getRange(atual._linha, 1, 1, cabecalhos.length)
        .setValues([linhaComoArray_(cabecalhos, nova)]);
      resultado.atualizadas++;
    } else {
      resultado.inalteradas++;
    }
  });

  if (paraAcrescentar.length) {
    var primeira = sh.getLastRow() + 1;
    sh.getRange(primeira, 1, paraAcrescentar.length, cabecalhos.length)
      .setValues(paraAcrescentar);
  }

  var apagar = (chavesParaApagar || [])
    .map(function (chave) { return porChave[texto_(chave)]; })
    .filter(function (linha) { return linha && linha._linha; })
    .sort(function (a, b) { return b._linha - a._linha; });
  apagar.forEach(function (linha) {
    sh.deleteRow(linha._linha);
    resultado.apagadas++;
  });

  return resultado;
}

function lerConfiguracao_() {
  var ss = garantirAbas_();
  var config = {};
  lerObjetos_(ss, 'Configuracao').linhas.forEach(function (linha) {
    config[texto_(linha.chave)] = texto_(linha.valor);
  });
  return config;
}

var DESCRICOES_CONFIG = {
  subtitulo_escola: 'Subtítulo da escola no timbre, vindo da Base Comum',
  endereco: 'Endereço da escola no timbre, vindo da Base Comum',
  logo_timbre: 'Logo da escola nos relatórios (URL, data:image ou link do Drive); vem da Base Comum ou do envio no próprio Visto!',
  logo_origem: 'De onde veio o logo atual: BASE (Base Comum) ou VISTO (enviado no aplicativo)',
  modo_uso: 'BASE (com Base Comum) ou INDIVIDUAL (professor sem Base Comum)',
  nome_professor: 'Nome do professor (uso individual ou cabeçalho)',
  regras_media_aprovacao: 'Média de aprovação da rede (padrão SEEC RN: 6)',
  regras_recuperacao_media: 'Média exigida após a recuperação (padrão: 5)',
  regras_recuperacao_peso_media: 'Peso da média anual na fórmula da recuperação (padrão: 2; prova peso 1)',
  regras_recuperacao_corte: 'Média anual mínima para ter recuperação (padrão: 2,5; vazio = sem corte)',
  regras_especial_ativa: 'Avaliação Especial de concluintes ligada (SIM/NAO; padrão SIM)',
  regras_periodos_tipo: 'Tipo dos períodos: BIMESTRE, TRIMESTRE ou SEMESTRE'
};

function gravarConfiguracao_(valores) {
  var ss = garantirAbas_();
  var existentes = lerObjetos_(ss, 'Configuracao').linhas;
  var descricoes = {};
  existentes.forEach(function (linha) { descricoes[texto_(linha.chave)] = texto_(linha.descricao); });
  Object.keys(DESCRICOES_CONFIG).forEach(function (chave) {
    if (!descricoes[chave]) descricoes[chave] = DESCRICOES_CONFIG[chave];
  });
  var linhas = Object.keys(valores).map(function (chave) {
    return { chave: chave, valor: valores[chave], descricao: descricoes[chave] || '' };
  });
  return gravarPorChave_('Configuracao', 'chave', linhas, []);
}

/* ---------------- leitura da Base Comum (sem escrever nela) ---------------- */

function extrairIdPlanilha_(endereco) {
  var texto = texto_(endereco);
  var achado = texto.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (achado) return achado[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(texto)) return texto;
  throw new Error('Não reconheci o endereço da Base Comum. Cole o link da planilha ou o ID dela.');
}

function ativo_(linha) {
  var status = texto_(linha.status).toUpperCase();
  return status === '' || status === 'ATIVA' || status === 'ATIVO' || status === 'CURSANDO';
}

function periodosPadrao_(anoLetivo) {
  return [1, 2, 3, 4].map(function (n) {
    return {
      id_periodo: 'BIM' + n,
      nome_periodo: n + 'º bimestre',
      ordem: n,
      tipo_periodo: 'BIMESTRE',
      ano_letivo: anoLetivo || '',
      origem: 'PADRAO',
      status: 'ATIVO'
    };
  });
}

/**
 * Logo do timbre guardado na Base Comum (chave logo_timbre), nas mesmas
 * regras do EduPonto passo 6: aceita URL http/https, data:image e link de
 * arquivo do Drive (convertido para a miniatura do Drive). Outro formato é
 * marcado incompatível e NÃO é importado, para não quebrar a ficha impressa.
 */
function normalizarLogoBase_(valor) {
  var texto = texto_(valor);
  if (!texto) return { logo: '', compativel: true, aviso: '' };
  if (/^data:image\//i.test(texto)) return { logo: texto, compativel: true, aviso: '' };
  var drive = texto.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([a-zA-Z0-9_-]+)/);
  if (drive) {
    return {
      logo: 'https://drive.google.com/thumbnail?id=' + drive[1] + '&sz=w400',
      compativel: true,
      aviso: 'Logo convertido do link do Drive para endereço de imagem. Confira se ele aparece na ficha; o arquivo precisa estar compartilhado para leitura.'
    };
  }
  if (/^https?:\/\/\S+$/i.test(texto)) return { logo: texto, compativel: true, aviso: '' };
  return {
    logo: '',
    compativel: false,
    aviso: 'O logo guardado na base não é um endereço de imagem (URL, data:image ou link do Drive), então ele não será importado. A ficha sai sem logo, só com o nome da escola.'
  };
}

/**
 * Lê a Base Comum e monta a prévia. Não grava nada, nem aqui nem na base.
 * A aba Apoio_Estudante não é lida: a camada restrita de NEE fica fora.
 */
function lerBaseComum(endereco) {
  garantirAbas_();
  var idBase = extrairIdPlanilha_(endereco);
  var base = SpreadsheetApp.openById(idBase);

  var configBase = {};
  lerObjetos_(base, 'Configuracao').linhas.forEach(function (linha) {
    configBase[texto_(linha.chave)] = texto_(linha.valor);
  });
  var anoLetivo = configBase.ano_letivo_ativo || '';

  var pessoas = {};
  lerObjetos_(base, 'Pessoas').linhas.forEach(function (p) {
    pessoas[texto_(p.id_pessoa)] = texto_(p.nome_social) || texto_(p.nome_completo);
  });
  var turmas = {};
  lerObjetos_(base, 'Turmas').linhas.forEach(function (t) { turmas[texto_(t.id_turma)] = t; });
  var disciplinas = {};
  lerObjetos_(base, 'Disciplinas').linhas.forEach(function (d) {
    disciplinas[texto_(d.id_disciplina)] = texto_(d.nome_disciplina);
  });

  var cursandoPorTurma = {};
  lerObjetos_(base, 'Matriculas').linhas.forEach(function (m) {
    if (texto_(m.situacao).toUpperCase() === 'CURSANDO') {
      var idTurma = texto_(m.id_turma);
      cursandoPorTurma[idTurma] = (cursandoPorTurma[idTurma] || 0) + 1;
    }
  });

  var jaImportadas = {};
  lerObjetos_(planilhaModulo_(), 'Alocacoes').linhas.forEach(function (a) {
    jaImportadas[texto_(a.id_alocacao_base)] = texto_(a.selecionada).toUpperCase() === 'SIM';
  });

  var alocacoes = lerObjetos_(base, 'Matriz_Alocacao').linhas
    .filter(ativo_)
    .map(function (a) {
      var turma = turmas[texto_(a.id_turma)] || {};
      return {
        id_alocacao_base: texto_(a.id_alocacao),
        id_turma_base: texto_(a.id_turma),
        nome_turma: texto_(turma.nome_turma) || texto_(a.id_turma),
        etapa: texto_(turma.etapa),
        id_disciplina_base: texto_(a.id_disciplina),
        nome_disciplina: disciplinas[texto_(a.id_disciplina)] || texto_(a.id_disciplina),
        id_professor_base: texto_(a.id_professor),
        nome_professor: pessoas[texto_(a.id_professor)] || '(sem professor na matriz)',
        aulas_semanais: texto_(a.aulas_semanais),
        estudantes_cursando: cursandoPorTurma[texto_(a.id_turma)] || 0,
        ja_importada: Object.prototype.hasOwnProperty.call(jaImportadas, texto_(a.id_alocacao)),
        selecionada_atual: !!jaImportadas[texto_(a.id_alocacao)]
      };
    })
    .sort(function (x, y) {
      return (x.nome_turma + x.nome_disciplina).localeCompare(y.nome_turma + y.nome_disciplina);
    });

  var periodosBase = lerObjetos_(base, 'Periodos_Letivos').linhas
    .filter(function (p) { return texto_(p.status).toUpperCase() !== 'ENCERRADO'; })
    .map(function (p) {
      return {
        id_periodo: texto_(p.id_periodo),
        nome_periodo: texto_(p.nome_periodo),
        ordem: Number(p.ordem) || 0,
        tipo_periodo: texto_(p.tipo_periodo),
        ano_letivo: anoLetivo,
        origem: 'BASE',
        status: 'ATIVO'
      };
    })
    .sort(function (x, y) { return x.ordem - y.ordem; });

  var logo = normalizarLogoBase_(configBase.logo_timbre);
  var configModulo = lerConfiguracao_();
  return {
    id_base_comum: idBase,
    escola: configBase.nome_escola || '',
    subtitulo: configBase.subtitulo_escola || '',
    endereco: configBase.endereco || '',
    municipio: configBase.municipio || '',
    uf: configBase.uf || '',
    logo: logo.logo,
    logo_compativel: logo.compativel,
    logo_aviso: logo.aviso,
    // O que o módulo já guarda, para a prévia mostrar base × atual e ninguém
    // sobrescrever o timbre em silêncio.
    timbre_atual: {
      escola: configModulo.nome_escola || '',
      subtitulo: configModulo.subtitulo_escola || '',
      endereco: configModulo.endereco || '',
      municipio: configModulo.municipio || '',
      uf: configModulo.uf || '',
      tem_logo: !!configModulo.logo_timbre
    },
    ano_letivo: anoLetivo,
    periodos: periodosBase.length ? periodosBase : periodosPadrao_(anoLetivo),
    periodos_da_base: periodosBase.length > 0,
    alocacoes: alocacoes
  };
}

/**
 * Confirma a importação escolhida na prévia. Relê a base (não confia na tela),
 * grava só nesta planilha e devolve as contagens. Nada é escrito na base.
 */
function confirmarImportacao(endereco, idsAlocacoesSelecionadas, importarConfiguracao) {
  garantirAbas_();
  var idBase = extrairIdPlanilha_(endereco);
  var base = SpreadsheetApp.openById(idBase);
  var selecionadas = {};
  (idsAlocacoesSelecionadas || []).forEach(function (id) { selecionadas[texto_(id)] = true; });
  var instante = agora_();

  var configBase = {};
  lerObjetos_(base, 'Configuracao').linhas.forEach(function (linha) {
    configBase[texto_(linha.chave)] = texto_(linha.valor);
  });
  var anoLetivo = configBase.ano_letivo_ativo || '';

  var pessoas = {};
  lerObjetos_(base, 'Pessoas').linhas.forEach(function (p) { pessoas[texto_(p.id_pessoa)] = p; });
  var turmasBase = {};
  lerObjetos_(base, 'Turmas').linhas.forEach(function (t) { turmasBase[texto_(t.id_turma)] = t; });
  var disciplinas = {};
  lerObjetos_(base, 'Disciplinas').linhas.forEach(function (d) {
    disciplinas[texto_(d.id_disciplina)] = texto_(d.nome_disciplina);
  });

  var alocacoesBase = lerObjetos_(base, 'Matriz_Alocacao').linhas.filter(ativo_);
  var turmasEscolhidas = {};
  var linhasAlocacoes = [];
  alocacoesBase.forEach(function (a) {
    var idAlocacao = texto_(a.id_alocacao);
    var escolhida = !!selecionadas[idAlocacao];
    if (escolhida) turmasEscolhidas[texto_(a.id_turma)] = true;
    linhasAlocacoes.push({
      id_alocacao_base: idAlocacao,
      id_turma_base: texto_(a.id_turma),
      nome_turma: texto_((turmasBase[texto_(a.id_turma)] || {}).nome_turma),
      id_disciplina_base: texto_(a.id_disciplina),
      nome_disciplina: disciplinas[texto_(a.id_disciplina)] || '',
      id_professor_base: texto_(a.id_professor),
      nome_professor: texto_((pessoas[texto_(a.id_professor)] || {}).nome_completo),
      aulas_semanais: texto_(a.aulas_semanais),
      selecionada: escolhida ? 'SIM' : 'NAO',
      status: 'ATIVA',
      importado_em: instante,
      origem: 'BASE',
      nivel: texto_((turmasBase[texto_(a.id_turma)] || {}).etapa).toUpperCase()
    });
  });
  // Só grava alocações escolhidas agora ou já importadas antes (para desmarcar
  // sem apagar). As demais continuam só na prévia, sem poluir a planilha.
  var jaImportadas = {};
  lerObjetos_(planilhaModulo_(), 'Alocacoes').linhas.forEach(function (a) {
    jaImportadas[texto_(a.id_alocacao_base)] = true;
  });
  linhasAlocacoes = linhasAlocacoes.filter(function (a) {
    return a.selecionada === 'SIM' || jaImportadas[a.id_alocacao_base];
  });
  var resAlocacoes = gravarPorChave_('Alocacoes', 'id_alocacao_base', linhasAlocacoes, []);

  var turmasExistentes = {};
  lerObjetos_(planilhaModulo_(), 'Turmas_Importadas').linhas.forEach(function (t) {
    turmasExistentes[texto_(t.id_turma_base)] = t;
  });
  var linhasTurmas = Object.keys(turmasEscolhidas).map(function (idTurma) {
    var t = turmasBase[idTurma] || {};
    var existente = turmasExistentes[idTurma] || {};
    return {
      id_turma_base: idTurma,
      nome_turma: texto_(t.nome_turma),
      etapa: texto_(t.etapa),
      serie_ano: texto_(t.serie_ano),
      turno: texto_(t.turno),
      ano_letivo: texto_(t.ano_letivo) || anoLetivo,
      status: texto_(t.status) || 'ATIVA',
      importado_em: instante,
      origem: 'BASE',
      // Marca manual de concluinte não é desfeita pela releitura.
      concluinte: texto_(existente.concluinte)
        || (detectarConcluinte_(t.nome_turma, t.serie_ano) ? 'SIM' : 'NAO')
    };
  });
  var resTurmas = gravarPorChave_('Turmas_Importadas', 'id_turma_base', linhasTurmas, []);

  var linhasEstudantes = [];
  lerObjetos_(base, 'Matriculas').linhas.forEach(function (m) {
    var idTurma = texto_(m.id_turma);
    if (!turmasEscolhidas[idTurma]) return;
    var pessoa = pessoas[texto_(m.id_pessoa)] || {};
    var chave = texto_(m.id_pessoa) ||
      ('MAT:' + texto_(m.numero_matricula) + '|' + idTurma);
    linhasEstudantes.push({
      chave_estudante: chave,
      id_pessoa_base: texto_(m.id_pessoa),
      id_matricula_base: texto_(m.id_matricula),
      numero_matricula: texto_(m.numero_matricula),
      nome_completo: texto_(pessoa.nome_social) || texto_(pessoa.nome_completo),
      id_turma_base: idTurma,
      situacao: texto_(m.situacao),
      status: 'ATIVO',
      importado_em: instante,
      origem: 'BASE'
    });
  });
  var resEstudantes = gravarPorChave_('Estudantes', 'chave_estudante', linhasEstudantes, []);

  var previa = lerBaseComum(endereco);
  var resPeriodos;
  if (previa.periodos_da_base) {
    // Períodos vêm da base (contagem e nomes); pesos configurados ficam.
    var pesosAtuais = lerObjetos_(planilhaModulo_(), 'Periodos').linhas
      .filter(function (p) { return texto_(p.status).toUpperCase() !== 'ENCERRADO'; })
      .sort(function (x, y) { return (Number(x.ordem) || 0) - (Number(y.ordem) || 0); })
      .map(function (p) { return numeroConfig_(p.peso, 1); });
    resPeriodos = sincronizarPeriodos_(previa.periodos.map(function (p, i) {
      return { nome: p.nome_periodo, peso: pesosAtuais[i] || 1, tipo: p.tipo_periodo,
        origem: 'BASE', ano_letivo: p.ano_letivo };
    }), true);
  } else {
    resPeriodos = gravarPorChave_('Periodos', 'id_periodo', previa.periodos.map(function (p) {
      p.peso = numeroConfig_(p.peso, 1); return p;
    }), []);
  }

  var configNova = { id_base_comum: idBase, versao_modulo: VERSAO_MODULO };
  if (importarConfiguracao) {
    // Campo vazio na base nunca apaga o que o módulo já guarda; logo em
    // formato incompatível também não entra (a prévia avisa antes).
    if (configBase.nome_escola) configNova.nome_escola = configBase.nome_escola;
    if (configBase.subtitulo_escola) configNova.subtitulo_escola = configBase.subtitulo_escola;
    if (configBase.endereco) configNova.endereco = configBase.endereco;
    if (configBase.municipio) configNova.municipio = configBase.municipio;
    if (configBase.uf) configNova.uf = configBase.uf;
    var logoImportar = normalizarLogoBase_(configBase.logo_timbre);
    if (logoImportar.logo) { configNova.logo_timbre = logoImportar.logo; configNova.logo_origem = 'BASE'; }
    if (anoLetivo) configNova.ano_letivo = anoLetivo;
  }
  gravarConfiguracao_(configNova);

  return {
    turmas: resTurmas,
    alocacoes: resAlocacoes,
    estudantes: resEstudantes,
    periodos: resPeriodos,
    periodos_da_base: previa.periodos_da_base,
    estado: obterEstado()
  };
}


/* ---------------- logo da escola guardado no próprio Visto! ---------------- */

/**
 * Limite do logo embutido (data URI) na célula da Configuracao. A célula da
 * planilha aceita 50 mil caracteres; 45 mil deixa margem segura. A tela
 * reduz a imagem antes de enviar para caber aqui.
 */
var LIMITE_LOGO_EMBUTIDO = 45000;

/**
 * Guarda (ou remove, com valor vazio) o logo da escola enviado pelo próprio
 * Visto!: imagem PNG/JPG reduzida na tela como data URI, endereço de imagem
 * ou link do Drive, nas mesmas regras do timbre da base. Fica na
 * Configuracao desta planilha e aparece no cabeçalho de todos os relatórios.
 * Reler a Base Comum com logo lá pode substituir; base sem logo nunca apaga
 * o logo guardado aqui. Nada é escrito na Base Comum.
 */
function salvarLogoEscola(valor) {
  garantirAbas_();
  var texto = texto_(valor);
  if (!texto) {
    gravarConfiguracao_({ logo_timbre: '', logo_origem: '' });
    return { logo_timbre: '', logo_origem: '' };
  }
  var logo;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(texto)) {
    if (texto.length > LIMITE_LOGO_EMBUTIDO) {
      throw new Error('A imagem ficou grande demais para guardar na planilha (' +
        texto.length + ' caracteres; limite ' + LIMITE_LOGO_EMBUTIDO +
        '). Tente uma imagem menor ou cole o endereço/link do logo.');
    }
    logo = texto;
  } else {
    var normalizado = normalizarLogoBase_(texto);
    if (!normalizado.compativel || !normalizado.logo) {
      throw new Error('Não reconheci esse logo. Envie uma imagem PNG ou JPG, ' +
        'ou cole um endereço de imagem (URL) ou link de arquivo do Drive.');
    }
    logo = normalizado.logo;
  }
  gravarConfiguracao_({ logo_timbre: logo, logo_origem: 'VISTO' });
  return { logo_timbre: logo, logo_origem: 'VISTO' };
}

/* ---------------- estado para a tela e salvamento da ficha ---------------- */

function semLinha_(linhas) {
  return linhas.map(function (linha) {
    var copia = {};
    Object.keys(linha).forEach(function (k) {
      if (k === '_linha') return;
      var valor = linha[k];
      // A planilha converte "2026-12-16 20:50:00" em data de verdade, e data
      // não atravessa a ponte google.script.run: a tela recebia o estado
      // quebrado e não montava a ficha. Tudo sai daqui como texto ou número.
      if (valor instanceof Date) {
        valor = Utilities.formatDate(valor, 'America/Fortaleza', 'yyyy-MM-dd HH:mm:ss');
      }
      copia[k] = valor;
    });
    return copia;
  });
}

function obterEstado() {
  var ss = garantirAbas_();
  var config = lerConfiguracao_();
  Object.keys(REGRAS_PADRAO).forEach(function (chave) {
    if (config[chave] === undefined) config[chave] = REGRAS_PADRAO[chave];
  });
  return {
    versao: VERSAO_MODULO,
    config: config,
    regras: regrasAtuais_(),
    turmas: semLinha_(lerObjetos_(ss, 'Turmas_Importadas').linhas),
    alocacoes: semLinha_(lerObjetos_(ss, 'Alocacoes').linhas.filter(function (a) {
      return texto_(a.selecionada).toUpperCase() === 'SIM';
    })),
    estudantes: semLinha_(lerObjetos_(ss, 'Estudantes').linhas),
    periodos: semLinha_(lerObjetos_(ss, 'Periodos').linhas
      .filter(function (p) { return texto_(p.status).toUpperCase() !== 'ENCERRADO'; })
      .map(function (p) { p.peso = numeroConfig_(p.peso, 1); return p; }))
      .sort(function (x, y) { return (Number(x.ordem) || 0) - (Number(y.ordem) || 0); }),
    atividades: semLinha_(lerObjetos_(ss, 'Atividades').linhas),
    componentes: semLinha_(lerObjetos_(ss, 'Componentes').linhas),
    sinais: semLinha_(lerObjetos_(ss, 'Sinais').linhas),
    notas: semLinha_(lerObjetos_(ss, 'Notas').linhas),
    extras: semLinha_(lerObjetos_(ss, 'Extras').linhas),
    fechamento: semLinha_(lerObjetos_(ss, 'Fechamento').linhas)
  };
}

/**
 * Salva a ficha de uma alocação num período: atividades, componentes, sinais,
 * notas, extras e fechamento. Sinal/nota vazios apagam a linha correspondente.
 * A prova de recuperação fica gravada na linha de fechamento do período atual
 * e a tela a lê de qualquer período da mesma alocação.
 */
function salvarFicha(ficha) {
  garantirAbas_();
  var instante = agora_();
  var idAlocacao = texto_(ficha.idAlocacao);
  var idPeriodo = texto_(ficha.idPeriodo);
  if (!idAlocacao || !idPeriodo) throw new Error('Ficha sem alocação ou período.');

  gravarPorChave_('Atividades', 'id_atividade', (ficha.atividades || []).map(function (a) {
    return {
      id_atividade: texto_(a.id), id_alocacao_base: idAlocacao, id_periodo: idPeriodo,
      rotulo: texto_(a.rotulo), ordem: a.ordem, status: texto_(a.status) || 'ATIVA',
      criado_em: texto_(a.criadoEm) || instante, atualizado_em: instante
    };
  }), ficha.atividadesRemovidas || []);

  gravarPorChave_('Componentes', 'id_componente', (ficha.componentes || []).map(function (c) {
    return {
      id_componente: texto_(c.id), id_alocacao_base: idAlocacao, id_periodo: idPeriodo,
      nome: texto_(c.nome), tipo: texto_(c.tipo), ativo: c.ativo ? 'SIM' : 'NAO',
      ordem: c.ordem, atualizado_em: instante
    };
  }), []);

  var sinaisGravar = [], sinaisApagar = [];
  (ficha.sinais || []).forEach(function (s) {
    var id = texto_(s.chaveEstudante) + '|' + texto_(s.idAtividade);
    if (texto_(s.sinal)) {
      sinaisGravar.push({
        id_sinal: id, chave_estudante: texto_(s.chaveEstudante),
        id_atividade: texto_(s.idAtividade), sinal: texto_(s.sinal), atualizado_em: instante
      });
    } else {
      sinaisApagar.push(id);
    }
  });
  gravarPorChave_('Sinais', 'id_sinal', sinaisGravar, sinaisApagar);

  var notasGravar = [], notasApagar = [];
  (ficha.notas || []).forEach(function (n) {
    var id = texto_(n.chaveEstudante) + '|' + texto_(n.idComponente) + '|' + texto_(n.campo);
    if (texto_(n.valor) !== '') {
      notasGravar.push({
        id_nota: id, chave_estudante: texto_(n.chaveEstudante),
        id_componente: texto_(n.idComponente), campo: texto_(n.campo),
        valor: n.valor, atualizado_em: instante
      });
    } else {
      notasApagar.push(id);
    }
  });
  gravarPorChave_('Notas', 'id_nota', notasGravar, notasApagar);

  var extrasGravar = [], extrasApagar = [];
  (ficha.extras || []).forEach(function (e) {
    var id = texto_(e.chaveEstudante) + '|' + idAlocacao + '|' + idPeriodo;
    if (Number(e.valor) > 0 || texto_(e.motivo)) {
      extrasGravar.push({
        id_extra: id, chave_estudante: texto_(e.chaveEstudante),
        id_alocacao_base: idAlocacao, id_periodo: idPeriodo,
        valor: e.valor, motivo: texto_(e.motivo), atualizado_em: instante
      });
    } else {
      extrasApagar.push(id);
    }
  });
  gravarPorChave_('Extras', 'id_extra', extrasGravar, extrasApagar);

  gravarPorChave_('Fechamento', 'id_fechamento', (ficha.fechamento || []).map(function (f) {
    return {
      id_fechamento: texto_(f.chaveEstudante) + '|' + idAlocacao + '|' + texto_(f.idPeriodo),
      chave_estudante: texto_(f.chaveEstudante), id_alocacao_base: idAlocacao,
      id_periodo: texto_(f.idPeriodo),
      media_bimestre: texto_(f.media) === '' ? '' : f.media,
      origem_media: texto_(f.origem) || 'CALCULADA',
      prova_recuperacao: texto_(f.prova) === '' ? '' : f.prova,
      prova_especial: texto_(f.provaEspecial) === '' ? '' : f.provaEspecial,
      atualizado_em: instante
    };
  }), []);

  return { salvo_em: instante };
}

/* ---------------- passo 3: regras, modo avulso e prova especial ---------------- */

var REGRAS_PADRAO = {
  regras_media_aprovacao: '6',
  regras_recuperacao_media: '5',
  regras_recuperacao_peso_media: '2',
  regras_recuperacao_corte: '2.5',
  regras_especial_ativa: 'SIM',
  regras_periodos_tipo: 'BIMESTRE'
};

function numeroConfig_(valor, padrao) {
  var n = Number(String(valor === null || valor === undefined ? '' : valor).replace(',', '.'));
  return isFinite(n) ? n : padrao;
}

function regrasAtuais_() {
  var config = lerConfiguracao_();
  var corteTexto = config.regras_recuperacao_corte;
  return {
    media_aprovacao: numeroConfig_(config.regras_media_aprovacao, 6),
    recuperacao_media: numeroConfig_(config.regras_recuperacao_media, 5),
    recuperacao_peso_media: numeroConfig_(config.regras_recuperacao_peso_media, 2),
    recuperacao_corte: corteTexto === '' || corteTexto === undefined
      ? (Object.prototype.hasOwnProperty.call(config, 'regras_recuperacao_corte') ? null : 2.5)
      : numeroConfig_(corteTexto, 2.5),
    especial_ativa: texto_(config.regras_especial_ativa || 'SIM').toUpperCase() !== 'NAO',
    periodos_tipo: texto_(config.regras_periodos_tipo || 'BIMESTRE').toUpperCase()
  };
}

function normalizarNome_(nome) {
  return texto_(nome).toLowerCase()
    .replace(/[áàâãä]/g, 'a').replace(/[éèêë]/g, 'e').replace(/[íìîï]/g, 'i')
    .replace(/[óòôõö]/g, 'o').replace(/[úùûü]/g, 'u').replace(/ç/g, 'c')
    .replace(/\s+/g, ' ');
}

function novoId_(prefixo) {
  return prefixo + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase();
}

function detectarConcluinte_(nomeTurma, serieAno) {
  var texto = normalizarNome_(nomeTurma + ' ' + serieAno);
  return /(^|\D)9\s*(o|º|ano)/.test(texto) || /(^|\D)3\s*(a|ª|serie)/.test(texto)
    || texto.indexOf('9 ano') !== -1 || texto.indexOf('3 serie') !== -1;
}

/**
 * Sincroniza a lista de períodos ativos com a configuração pedida,
 * preservando os IDs existentes por ordem (notas já lançadas continuam
 * apontando para o mesmo período). Reduzir o número de períodos com
 * lançamento nos períodos que sairiam exige confirmação explícita; mesmo
 * confirmado, o período é encerrado, nunca apagado — o histórico fica.
 */
function sincronizarPeriodos_(listaPedida, confirmarRemocao) {
  var ss = garantirAbas_();
  var existentes = lerObjetos_(ss, 'Periodos').linhas
    .sort(function (x, y) { return (Number(x.ordem) || 0) - (Number(y.ordem) || 0); });
  var ativos = existentes.filter(function (p) {
    return texto_(p.status).toUpperCase() !== 'ENCERRADO';
  });
  var saindo = ativos.slice(listaPedida.length);
  if (saindo.length && !confirmarRemocao) {
    var idsSaindo = {};
    saindo.forEach(function (p) { idsSaindo[texto_(p.id_periodo)] = texto_(p.nome_periodo); });
    var comLancamento = [];
    ['Atividades', 'Componentes', 'Fechamento', 'Extras'].forEach(function (aba) {
      lerObjetos_(ss, aba).linhas.forEach(function (linha) {
        var nome = idsSaindo[texto_(linha.id_periodo)];
        if (nome && comLancamento.indexOf(nome) === -1) comLancamento.push(nome);
      });
    });
    if (comLancamento.length) {
      throw new Error('CONFIRMAR_REMOCAO_PERIODOS: ' + comLancamento.join(', ') +
        ' já tem lançamento. Confirmando, esses períodos são encerrados (saem da tela e dos relatórios) sem apagar o histórico guardado.');
    }
  }
  var linhas = listaPedida.map(function (pedido, i) {
    var existente = ativos[i] || existentes[i];
    return {
      id_periodo: existente ? texto_(existente.id_periodo) : ('PER' + (i + 1) + '-' + novoId_('')),
      nome_periodo: texto_(pedido.nome) || ((i + 1) + 'º período'),
      ordem: i + 1,
      tipo_periodo: texto_(pedido.tipo) || 'BIMESTRE',
      ano_letivo: texto_(pedido.ano_letivo) || (existente ? texto_(existente.ano_letivo) : ''),
      origem: texto_(pedido.origem) || (existente ? texto_(existente.origem) : 'CONFIGURACAO'),
      status: 'ATIVO',
      peso: numeroConfig_(pedido.peso, existente ? numeroConfig_(existente.peso, 1) : 1)
    };
  });
  saindo.forEach(function (p) {
    linhas.push({
      id_periodo: texto_(p.id_periodo), nome_periodo: texto_(p.nome_periodo),
      ordem: Number(p.ordem) || 99, tipo_periodo: texto_(p.tipo_periodo),
      ano_letivo: texto_(p.ano_letivo), origem: texto_(p.origem),
      status: 'ENCERRADO', peso: numeroConfig_(p.peso, 1)
    });
  });
  return gravarPorChave_('Periodos', 'id_periodo', linhas, []);
}

/**
 * Salva as regras da rede e a lista de períodos (nomes e pesos).
 * valores: {mediaAprovacao, recuperacaoMedia, recuperacaoPesoMedia,
 * recuperacaoCorte ('' = sem corte), especialAtiva, periodosTipo,
 * periodos:[{nome,peso}], confirmarRemocao}
 */
function salvarRegras(valores) {
  garantirAbas_();
  valores = valores || {};
  var periodos = (valores.periodos || []).filter(function (p) { return texto_(p.nome); });
  if (periodos.length < 1 || periodos.length > 6) {
    throw new Error('Informe de 1 a 6 períodos do ano.');
  }
  periodos.forEach(function (p) {
    if (!(numeroConfig_(p.peso, 1) > 0)) throw new Error('O peso de cada período precisa ser maior que zero.');
  });
  var media = numeroConfig_(valores.mediaAprovacao, 6);
  var recMedia = numeroConfig_(valores.recuperacaoMedia, 5);
  var recPeso = numeroConfig_(valores.recuperacaoPesoMedia, 2);
  if (!(media > 0 && media <= 10)) throw new Error('A média de aprovação precisa estar entre 0 e 10.');
  if (!(recMedia > 0 && recMedia <= 10)) throw new Error('A média da recuperação precisa estar entre 0 e 10.');
  if (!(recPeso >= 0)) throw new Error('O peso da média anual na recuperação não pode ser negativo.');
  var tipo = texto_(valores.periodosTipo || 'BIMESTRE').toUpperCase();
  sincronizarPeriodos_(periodos.map(function (p) {
    return { nome: p.nome, peso: p.peso, tipo: tipo, origem: 'CONFIGURACAO' };
  }), !!valores.confirmarRemocao);
  gravarConfiguracao_({
    regras_media_aprovacao: String(media),
    regras_recuperacao_media: String(recMedia),
    regras_recuperacao_peso_media: String(recPeso),
    regras_recuperacao_corte: texto_(valores.recuperacaoCorte) === ''
      ? '' : String(numeroConfig_(valores.recuperacaoCorte, 2.5)),
    regras_especial_ativa: valores.especialAtiva ? 'SIM' : 'NAO',
    regras_periodos_tipo: tipo,
    versao_modulo: VERSAO_MODULO
  });
  return { estado: obterEstado() };
}

/** Uso individual: dados da escola/professor informados uma vez. */
function salvarUsoIndividual(valores) {
  garantirAbas_();
  valores = valores || {};
  var config = { modo_uso: 'INDIVIDUAL', versao_modulo: VERSAO_MODULO };
  if (texto_(valores.nomeEscola)) config.nome_escola = texto_(valores.nomeEscola);
  if (texto_(valores.municipio)) config.municipio = texto_(valores.municipio);
  if (texto_(valores.uf)) config.uf = texto_(valores.uf).toUpperCase();
  if (texto_(valores.nomeProfessor)) config.nome_professor = texto_(valores.nomeProfessor);
  if (texto_(valores.anoLetivo)) config.ano_letivo = texto_(valores.anoLetivo);
  if (texto_(valores.endereco)) config.endereco = texto_(valores.endereco);
  gravarConfiguracao_(config);
  // Sem períodos ainda, nasce com os 4 bimestres padrão (editáveis nas regras).
  var periodos = lerObjetos_(planilhaModulo_(), 'Periodos').linhas
    .filter(function (p) { return texto_(p.status).toUpperCase() !== 'ENCERRADO'; });
  if (!periodos.length) {
    sincronizarPeriodos_(periodosPadrao_(texto_(valores.anoLetivo)).map(function (p) {
      return { nome: p.nome_periodo, peso: 1, tipo: 'BIMESTRE', origem: 'PADRAO', ano_letivo: p.ano_letivo };
    }), false);
  }
  return { estado: obterEstado() };
}

/** Cria turma avulsa (uso individual), já selecionada para a ficha. */
function criarTurmaAvulsa(valores) {
  garantirAbas_();
  valores = valores || {};
  var nomeTurma = texto_(valores.nomeTurma);
  var disciplina = texto_(valores.disciplina);
  if (!nomeTurma || !disciplina) throw new Error('Informe o nome da turma e a disciplina.');
  var nivel = texto_(valores.nivel).toUpperCase() === 'MEDIO' ? 'MEDIO' : 'FUNDAMENTAL';
  var config = lerConfiguracao_();
  var idTurma = novoId_('AV-T-');
  var idAlocacao = novoId_('AV-A-');
  var instante = agora_();
  gravarPorChave_('Turmas_Importadas', 'id_turma_base', [{
    id_turma_base: idTurma, nome_turma: nomeTurma, etapa: nivel, serie_ano: nomeTurma,
    turno: '', ano_letivo: texto_(valores.anoLetivo) || config.ano_letivo || '',
    status: 'ATIVA', importado_em: instante, origem: 'AVULSO',
    concluinte: valores.concluinte ? 'SIM' : 'NAO'
  }], []);
  gravarPorChave_('Alocacoes', 'id_alocacao_base', [{
    id_alocacao_base: idAlocacao, id_turma_base: idTurma, nome_turma: nomeTurma,
    id_disciplina_base: '', nome_disciplina: disciplina, id_professor_base: '',
    nome_professor: texto_(valores.nomeProfessor) || config.nome_professor || '',
    aulas_semanais: '', selecionada: 'SIM', status: 'ATIVA',
    importado_em: instante, origem: 'AVULSO', nivel: nivel
  }], []);
  var periodos = lerObjetos_(planilhaModulo_(), 'Periodos').linhas
    .filter(function (p) { return texto_(p.status).toUpperCase() !== 'ENCERRADO'; });
  if (!periodos.length) {
    sincronizarPeriodos_(periodosPadrao_(config.ano_letivo || '').map(function (p) {
      return { nome: p.nome_periodo, peso: 1, tipo: 'BIMESTRE', origem: 'PADRAO' };
    }), false);
  }
  return { id_alocacao: idAlocacao, estado: obterEstado() };
}

function alocacaoPorId_(idAlocacao) {
  var achada = null;
  lerObjetos_(planilhaModulo_(), 'Alocacoes').linhas.forEach(function (a) {
    if (texto_(a.id_alocacao_base) === texto_(idAlocacao)) achada = a;
  });
  return achada;
}

/**
 * Grava estudantes colados da lista de assinatura numa turma avulsa.
 * O servidor confere de novo: matrícula é a chave quando houver; sem
 * matrícula, nome normalizado. Recolar a mesma lista não duplica.
 */
function importarListaAvulsa(idAlocacao, linhasSelecionadas) {
  garantirAbas_();
  var alocacao = alocacaoPorId_(idAlocacao);
  if (!alocacao) throw new Error('Turma não encontrada para importar a lista.');
  if (texto_(alocacao.origem).toUpperCase() !== 'AVULSO') {
    throw new Error('A lista colada só entra em turma de uso individual; turma da Base Comum se atualiza relendo a base.');
  }
  var idTurma = texto_(alocacao.id_turma_base);
  var existentes = lerObjetos_(planilhaModulo_(), 'Estudantes').linhas
    .filter(function (e) { return texto_(e.id_turma_base) === idTurma; });
  var porMatricula = {}, porNome = {};
  existentes.forEach(function (e) {
    if (texto_(e.numero_matricula)) porMatricula[texto_(e.numero_matricula)] = e;
    porNome[normalizarNome_(e.nome_completo)] = e;
  });
  var instante = agora_();
  var novas = [], inseridos = 0, jaExistiam = 0, ignorados = 0;
  (linhasSelecionadas || []).forEach(function (linha) {
    var nome = texto_(linha.nome);
    var matricula = texto_(linha.matricula);
    if (!nome) { ignorados++; return; }
    var existente = (matricula && porMatricula[matricula]) || porNome[normalizarNome_(nome)];
    if (existente) {
      jaExistiam++;
      // Reativa quem estava inativo e completa a matrícula que faltava.
      novas.push({
        chave_estudante: texto_(existente.chave_estudante),
        id_pessoa_base: texto_(existente.id_pessoa_base),
        id_matricula_base: texto_(existente.id_matricula_base),
        numero_matricula: matricula || texto_(existente.numero_matricula),
        nome_completo: texto_(existente.nome_completo) || nome,
        id_turma_base: idTurma, situacao: 'CURSANDO', status: 'ATIVO',
        importado_em: texto_(existente.importado_em) || instante,
        origem: texto_(existente.origem) || 'AVULSO'
      });
      return;
    }
    var chave = 'AVULSO|' + idTurma + '|' + (matricula || ('NOME:' + normalizarNome_(nome)));
    novas.push({
      chave_estudante: chave, id_pessoa_base: '', id_matricula_base: '',
      numero_matricula: matricula, nome_completo: nome, id_turma_base: idTurma,
      situacao: 'CURSANDO', status: 'ATIVO', importado_em: instante, origem: 'AVULSO'
    });
    if (matricula) porMatricula[matricula] = novas[novas.length - 1];
    porNome[normalizarNome_(nome)] = novas[novas.length - 1];
    inseridos++;
  });
  gravarPorChave_('Estudantes', 'chave_estudante', novas, []);
  return { inseridos: inseridos, ja_existiam: jaExistiam, ignorados: ignorados, estado: obterEstado() };
}

/**
 * Edita/exclui estudantes de turma avulsa em massa. Excluir inativa
 * (preserva histórico de notas); editar troca nome/matrícula.
 */
function atualizarEstudantesAvulsos(idAlocacao, atualizacoes) {
  garantirAbas_();
  var alocacao = alocacaoPorId_(idAlocacao);
  if (!alocacao || texto_(alocacao.origem).toUpperCase() !== 'AVULSO') {
    throw new Error('Só turma de uso individual edita estudantes por aqui.');
  }
  var idTurma = texto_(alocacao.id_turma_base);
  var porChave = {};
  lerObjetos_(planilhaModulo_(), 'Estudantes').linhas.forEach(function (e) {
    if (texto_(e.id_turma_base) === idTurma) porChave[texto_(e.chave_estudante)] = e;
  });
  var linhas = [];
  (atualizacoes || []).forEach(function (a) {
    var atual = porChave[texto_(a.chave)];
    if (!atual) return;
    var excluir = texto_(a.acao).toUpperCase() === 'EXCLUIR';
    linhas.push({
      chave_estudante: texto_(atual.chave_estudante),
      id_pessoa_base: texto_(atual.id_pessoa_base),
      id_matricula_base: texto_(atual.id_matricula_base),
      numero_matricula: a.matricula === undefined ? texto_(atual.numero_matricula) : texto_(a.matricula),
      nome_completo: texto_(a.nome) || texto_(atual.nome_completo),
      id_turma_base: idTurma,
      situacao: excluir ? 'INATIVO' : (texto_(a.acao).toUpperCase() === 'REATIVAR' ? 'CURSANDO' : texto_(atual.situacao) || 'CURSANDO'),
      status: excluir ? 'INATIVO' : 'ATIVO',
      importado_em: texto_(atual.importado_em), origem: texto_(atual.origem) || 'AVULSO'
    });
  });
  gravarPorChave_('Estudantes', 'chave_estudante', linhas, []);
  return { atualizados: linhas.length, estado: obterEstado() };
}

/** Marca/desmarca turma concluinte (9º ano/3ª série) para a prova especial. */
function marcarTurmaConcluinte(idTurma, concluinte) {
  garantirAbas_();
  var turma = null;
  lerObjetos_(planilhaModulo_(), 'Turmas_Importadas').linhas.forEach(function (t) {
    if (texto_(t.id_turma_base) === texto_(idTurma)) turma = t;
  });
  if (!turma) throw new Error('Turma não encontrada.');
  gravarPorChave_('Turmas_Importadas', 'id_turma_base', [{
    id_turma_base: texto_(turma.id_turma_base), nome_turma: texto_(turma.nome_turma),
    etapa: texto_(turma.etapa), serie_ano: texto_(turma.serie_ano), turno: texto_(turma.turno),
    ano_letivo: texto_(turma.ano_letivo), status: texto_(turma.status) || 'ATIVA',
    importado_em: texto_(turma.importado_em), origem: texto_(turma.origem),
    concluinte: concluinte ? 'SIM' : 'NAO'
  }], []);
  return { estado: obterEstado() };
}
