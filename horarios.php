<?php
/* Datas e horários DISPONÍVEIS (público, só leitura).
   GET horarios.php?dias=21          -> resumo dos próximos dias com quantos horários livres
   GET horarios.php?data=2026-11-25  -> lista dos horários livres daquele dia
   Não devolve nome, telefone nem nada dos clientes. */
require __DIR__ . '/config.php';
exigir_metodo('GET');

$agora = new DateTime();
$hoje  = new DateTime('today');

/* Horários ainda disponíveis em um dia: dentro do expediente, ainda no futuro e sem agendamento ativo */
function livres_do_dia($dataTexto, $ocupados, $agora)
{
    $livres = [];
    foreach (horarios_do_dia($dataTexto) as $hora) {
        if (isset($ocupados[$hora])) {
            continue;
        }
        if (new DateTime("$dataTexto $hora") <= $agora) {
            continue;
        }
        $livres[] = $hora;
    }
    return $livres;
}

/* Horários ocupados (não cancelados) entre duas datas: ['2026-11-25' => ['09:00' => true, ...]] */
function ocupados_entre($de, $ate)
{
    $st = pdo()->prepare("SELECT data, TIME_FORMAT(hora, '%H:%i') AS hora
                            FROM agendamentos
                           WHERE data BETWEEN ? AND ? AND status <> 'cancelado'");
    $st->execute([$de, $ate]);
    $mapa = [];
    foreach ($st->fetchAll() as $r) {
        $mapa[$r['data']][$r['hora']] = true;
    }
    return $mapa;
}

/* ---- modo 1: um dia específico ---- */
if (isset($_GET['data'])) {
    $data = (string)$_GET['data'];
    if (!data_valida($data)) {
        responder(400, ['erro' => 'Data inválida.']);
    }
    $limite = (clone $hoje)->modify('+' . DIAS_ANTECEDENCIA . ' days');
    $dt = new DateTime($data);
    if ($dt < $hoje || $dt > $limite) {
        responder(200, ['data' => $data, 'livres' => []]);
    }
    $ocupados = ocupados_entre($data, $data);
    responder(200, ['data' => $data, 'livres' => livres_do_dia($data, $ocupados[$data] ?? [], $agora)]);
}

/* ---- modo 2: resumo dos próximos dias ---- */
$dias = (int)($_GET['dias'] ?? 21);
$dias = max(1, min($dias, DIAS_ANTECEDENCIA));

$ultimo   = (clone $hoje)->modify('+' . ($dias - 1) . ' days');
$ocupados = ocupados_entre($hoje->format('Y-m-d'), $ultimo->format('Y-m-d'));

$resultado = [];
for ($i = 0; $i < $dias; $i++) {
    $d = (clone $hoje)->modify("+$i days");
    $dataTexto = $d->format('Y-m-d');
    $total = count(horarios_do_dia($dataTexto));
    if ($total === 0) {
        continue; // domingo: fechado, nem aparece
    }
    $livres = livres_do_dia($dataTexto, $ocupados[$dataTexto] ?? [], $agora);
    $resultado[] = ['data' => $dataTexto, 'livres' => count($livres), 'total' => $total];
}
responder(200, ['dias' => $resultado]);