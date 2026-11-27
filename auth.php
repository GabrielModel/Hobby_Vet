<?php
/* Autenticação do painel admin.
   GET  auth.php?acao=sessao  -> {logado, nome}
   POST auth.php?acao=login   -> {email, senha}
   POST auth.php?acao=logout
   POST auth.php?acao=senha   -> {atual, nova}  (precisa estar logado) */
require __DIR__ . '/config.php';
iniciar_sessao();

$acao = $_GET['acao'] ?? '';

if ($acao === 'sessao') {
    exigir_metodo('GET');
    responder(200, ['logado' => !empty($_SESSION['uid']), 'nome' => $_SESSION['nome'] ?? null]);
}

if ($acao === 'login') {
    exigir_metodo('POST');
    exigir_ajax();
    $in    = entrada_json();
    $email = strtolower(trim((string)($in['email'] ?? '')));
    $senha = (string)($in['senha'] ?? '');

    $st = pdo()->prepare('SELECT id, nome, senha_hash FROM usuarios WHERE email = ?');
    $st->execute([$email]);
    $u = $st->fetch();

    if (!$u || !password_verify($senha, $u['senha_hash'])) {
        usleep(500000); // atrasa tentativas erradas
        responder(401, ['erro' => 'E-mail ou senha incorretos.']);
    }

    session_regenerate_id(true);
    $_SESSION['uid']  = (int)$u['id'];
    $_SESSION['nome'] = $u['nome'];
    responder(200, ['ok' => true, 'nome' => $u['nome']]);
}

if ($acao === 'logout') {
    exigir_metodo('POST');
    exigir_ajax();
    $_SESSION = [];
    session_destroy();
    responder(200, ['ok' => true]);
}

if ($acao === 'senha') {
    exigir_metodo('POST');
    exigir_ajax();
    exigir_admin();
    $in    = entrada_json();
    $atual = (string)($in['atual'] ?? '');
    $nova  = (string)($in['nova'] ?? '');

    if (tamanho_texto($nova) < 8) {
        erro_validacao('A nova senha precisa ter pelo menos 8 caracteres.');
    }
    $st = pdo()->prepare('SELECT senha_hash FROM usuarios WHERE id = ?');
    $st->execute([$_SESSION['uid']]);
    $u = $st->fetch();
    if (!$u || !password_verify($atual, $u['senha_hash'])) {
        responder(401, ['erro' => 'A senha atual está incorreta.']);
    }
    pdo()->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')
         ->execute([password_hash($nova, PASSWORD_DEFAULT), $_SESSION['uid']]);
    responder(200, ['ok' => true]);
}

responder(400, ['erro' => 'Ação inválida.']);