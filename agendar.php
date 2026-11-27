<?php
/* Cria um agendamento vindo do site (público). Entra como "pendente" e aparece no painel admin. */
require __DIR__ . '/config.php';
exigir_metodo('POST');
exigir_ajax();

$in = entrada_json();

// Campo-isca escondido no formulário: robôs preenchem, pessoas não. Finge sucesso e não grava.
if (!empty($in['website'])) {
    responder(200, ['ok' => true]);
}

$in['status'] = 'pendente'; // o site nunca decide o status
$dados = validar_agendamento($in, true);
$id = inserir_agendamento($dados, 'site');

responder(201, ['ok' => true, 'id' => (string)$id, 'data' => $dados['data'], 'hora' => $dados['hora']]);