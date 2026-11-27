<?php
/* ===== Configuração da API da Hobby Clínica e Pet Shop =====
   Padrão do XAMPP: usuário "root" e senha vazia.
   Compatível com PHP 7.4 ou superior. */

const DB_HOST  = '127.0.0.1';
const DB_NOME  = 'hobby_clinica';
const DB_USER  = 'root';
const DB_SENHA = '';

date_default_timezone_set('America/Sao_Paulo');

const SERVICOS = ['Consulta', 'Vacinação', 'Exame', 'Cirurgia', 'Banho', 'Banho e tosa'];
// Veterinária e banho e tosa têm agendas separadas (veja agenda.js). Para isso no banco,
// troque o índice UNIQUE (data, hora) por UNIQUE (data, hora, area) e grave a área de cada serviço.
const ESPECIES = ['Cachorro', 'Gato', 'Outro'];
const STATUS_VALIDOS = ['pendente', 'confirmado', 'concluido', 'cancelado'];
const DIAS_ANTECEDENCIA = 60; // até quantos dias à frente o site aceita agendar

/* ---------- resposta JSON ---------- */
function responder($codigo, $dados)
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------- banco ---------- */
function pdo()
{
    static $pdo = null;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                'mysql:host=' . DB_HOST . ';dbname=' . DB_NOME . ';charset=utf8mb4',
                DB_USER,
                DB_SENHA,
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
            $pdo->exec("SET time_zone = '-03:00'");
        } catch (PDOException $e) {
            responder(500, ['erro' => 'Não consegui conectar ao banco. Veja se o MySQL do XAMPP está ligado e se o arquivo sql/hobby_clinica.sql foi importado.']);
        }
    }
    return $pdo;
}

/* ---------- entrada e proteção básica ---------- */
function entrada_json()
{
    $bruto = file_get_contents('php://input');
    $dados = json_decode($bruto, true);
    if (!is_array($dados)) {
        responder(400, ['erro' => 'Requisição inválida.']);
    }
    return $dados;
}

// O site manda esse cabeçalho em toda gravação. Um formulário de outro site não
// consegue enviá-lo, o que protege o painel contra requisições forjadas (CSRF).
function exigir_ajax()
{
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
        responder(403, ['erro' => 'Requisição não permitida.']);
    }
}

function exigir_metodo($metodo)
{
    if ($_SERVER['REQUEST_METHOD'] !== $metodo) {
        responder(405, ['erro' => 'Método não permitido.']);
    }
}

/* ---------- sessão do administrador ---------- */
function iniciar_sessao()
{
    if (session_status() === PHP_SESSION_NONE) {
        session_name('hobby_admin');
        session_set_cookie_params(['path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
        session_start();
    }
}

function exigir_admin()
{
    iniciar_sessao();
    if (empty($_SESSION['uid'])) {
        responder(401, ['erro' => 'Faça login para continuar.']);
    }
}

/* ---------- regras de horário (iguais às do agenda.js) ----------
   Seg a sex: 9h às 19h | Sábado: 9h às 14h | Domingo: fechado | de 30 em 30 min */
function data_valida($texto)
{
    $d = DateTime::createFromFormat('Y-m-d', (string)$texto);
    return $d && $d->format('Y-m-d') === $texto;
}

function horarios_do_dia($dataTexto)
{
    $dia = (int)(new DateTime($dataTexto))->format('w'); // 0 = domingo
    if ($dia === 0) {
        return [];
    }
    $fim = $dia === 6 ? 14 : 19;
    $lista = [];
    for ($h = 9; $h < $fim; $h++) {
        $lista[] = sprintf('%02d:00', $h);
        $lista[] = sprintf('%02d:30', $h);
    }
    return $lista;
}

/* Linha do banco no formato que o front-end espera */
function linha_agendamento($r)
{
    return [
        'id'      => (string)$r['id'],
        'tutor'   => $r['tutor'],
        'fone'    => $r['fone'],
        'pet'     => $r['pet'],
        'especie' => $r['especie'],
        'servico' => $r['servico'],
        'data'    => $r['data'],
        'hora'    => substr($r['hora'], 0, 5),
        'status'  => $r['status'],
        'obs'     => $r['obs'] ?? '',
        'origem'  => $r['origem'],
        'criado'  => (new DateTime($r['criado_em']))->format('c'),
    ];
}

/* ---------- validação de agendamentos ---------- */
// conta caracteres (não bytes), sem depender da extensão mbstring
function tamanho_texto($texto)
{
    return (int)preg_match_all('/./su', (string)$texto);
}

function erro_validacao($mensagem)
{
    responder(422, ['erro' => $mensagem]);
}

/* Valida e limpa os dados. $publico = regras mais rígidas (só horário futuro, até DIAS_ANTECEDENCIA dias) */
function validar_agendamento($in, $publico)
{
    $tutor   = trim((string)($in['tutor'] ?? ''));
    $fone    = trim((string)($in['fone'] ?? ''));
    $pet     = trim((string)($in['pet'] ?? ''));
    $especie = (string)($in['especie'] ?? 'Cachorro');
    $servico = (string)($in['servico'] ?? 'Consulta');
    $data    = (string)($in['data'] ?? '');
    $hora    = (string)($in['hora'] ?? '');
    $obs     = trim((string)($in['obs'] ?? ''));
    $status  = (string)($in['status'] ?? 'pendente');

    if ($tutor === '' || tamanho_texto($tutor) > 120) erro_validacao('Informe o nome do tutor (até 120 caracteres).');
    $digitos = preg_replace('/\D/', '', $fone);
    if (strlen($digitos) < 10 || strlen($digitos) > 13) erro_validacao('Informe um telefone com DDD.');
    if ($pet === '' || tamanho_texto($pet) > 80) erro_validacao('Informe o nome do pet (até 80 caracteres).');
    if (!in_array($especie, ESPECIES, true)) erro_validacao('Espécie inválida.');
    if (!in_array($servico, SERVICOS, true)) erro_validacao('Serviço inválido.');
    if (!in_array($status, STATUS_VALIDOS, true)) erro_validacao('Status inválido.');
    if (tamanho_texto($obs) > 500) erro_validacao('Observações muito longas (máximo 500 caracteres).');
    if (!data_valida($data)) erro_validacao('Escolha uma data válida.');
    $expediente = horarios_do_dia($data);
    if (!$expediente) erro_validacao('A clínica não atende aos domingos. Escolha outro dia.');
    if (!in_array($hora, $expediente, true)) erro_validacao('Esse horário não existe no expediente da clínica.');

    if ($publico) {
        if (new DateTime("$data $hora") <= new DateTime()) erro_validacao('Esse horário já passou. Escolha outro.');
        $limite = (new DateTime('today'))->modify('+' . DIAS_ANTECEDENCIA . ' days');
        if (new DateTime($data) > $limite) erro_validacao('Ainda não abrimos a agenda para essa data.');
    }

    return [
        'tutor' => $tutor, 'fone' => $fone, 'pet' => $pet, 'especie' => $especie, 'servico' => $servico,
        'data' => $data, 'hora' => $hora, 'status' => $status, 'obs' => $obs === '' ? null : $obs,
    ];
}

/* Grava um agendamento novo. A trava de horário duplicado é do banco (índice UNIQUE). */
function inserir_agendamento($d, $origem)
{
    try {
        $st = pdo()->prepare('INSERT INTO agendamentos (tutor, fone, pet, especie, servico, data, hora, status, obs, origem)
                              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $st->execute([$d['tutor'], $d['fone'], $d['pet'], $d['especie'], $d['servico'],
                      $d['data'], $d['hora'], $d['status'], $d['obs'], $origem]);
        return (int)pdo()->lastInsertId();
    } catch (PDOException $e) {
        if ((int)($e->errorInfo[1] ?? 0) === 1062) {
            responder(409, ['erro' => 'Esse horário acabou de ser ocupado. Escolha outro, por favor.']);
        }
        throw $e;
    }
}