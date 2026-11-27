<?php
/* CRUD de agendamentos do painel (só administrador logado).
   GET    agendamentos.php[?de=AAAA-MM-DD&ate=AAAA-MM-DD]  -> lista
   POST   agendamentos.php   {campos}      -> cria
   PUT    agendamentos.php   {id, campos}  -> atualiza (pode mandar só alguns campos)
   DELETE agendamentos.php?id=123          -> exclui */
require __DIR__ . '/config.php';
exigir_admin();

$metodo = $_SERVER['REQUEST_METHOD'];

function buscar_agendamento($id)
{
    $st = pdo()->prepare('SELECT * FROM agendamentos WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch();
}

/* ---- listar ---- */
if ($metodo === 'GET') {
    $de  = (string)($_GET['de'] ?? '');
    $ate = (string)($_GET['ate'] ?? '');
    $sql = 'SELECT * FROM agendamentos';
    $args = [];
    if (data_valida($de) && data_valida($ate)) {
        $sql .= ' WHERE data BETWEEN ? AND ?';
        $args = [$de, $ate];
    }
    $st = pdo()->prepare($sql . ' ORDER BY data, hora');
    $st->execute($args);
    responder(200, ['agendamentos' => array_map('linha_agendamento', $st->fetchAll())]);
}

exigir_ajax();

/* ---- criar ---- */
if ($metodo === 'POST') {
    $dados = validar_agendamento(entrada_json(), false);
    $id = inserir_agendamento($dados, 'admin');
    responder(201, ['agendamento' => linha_agendamento(buscar_agendamento($id))]);
}

/* ---- atualizar ---- */
if ($metodo === 'PUT') {
    $in = entrada_json();
    $id = (int)($in['id'] ?? 0);
    $atual = $id ? buscar_agendamento($id) : false;
    if (!$atual) {
        responder(404, ['erro' => 'Agendamento não encontrado.']);
    }

    // junta o que já existe com o que veio na requisição e valida tudo de novo
    $mesclado = array_merge([
        'tutor' => $atual['tutor'], 'fone' => $atual['fone'], 'pet' => $atual['pet'],
        'especie' => $atual['especie'], 'servico' => $atual['servico'],
        'data' => $atual['data'], 'hora' => substr($atual['hora'], 0, 5),
        'status' => $atual['status'], 'obs' => $atual['obs'],
    ], array_intersect_key($in, array_flip(['tutor', 'fone', 'pet', 'especie', 'servico', 'data', 'hora', 'status', 'obs'])));
    $d = validar_agendamento($mesclado, false);

    try {
        $st = pdo()->prepare('UPDATE agendamentos
                                 SET tutor=?, fone=?, pet=?, especie=?, servico=?, data=?, hora=?, status=?, obs=?
                               WHERE id=?');
        $st->execute([$d['tutor'], $d['fone'], $d['pet'], $d['especie'], $d['servico'],
                      $d['data'], $d['hora'], $d['status'], $d['obs'], $id]);
    } catch (PDOException $e) {
        if ((int)($e->errorInfo[1] ?? 0) === 1062) {
            responder(409, ['erro' => 'Esse horário já está ocupado por outro agendamento.']);
        }
        throw $e;
    }
    responder(200, ['agendamento' => linha_agendamento(buscar_agendamento($id))]);
}

/* ---- excluir ---- */
if ($metodo === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    pdo()->prepare('DELETE FROM agendamentos WHERE id = ?')->execute([$id]);
    responder(200, ['ok' => true]);
}

responder(405, ['erro' => 'Método não permitido.']);