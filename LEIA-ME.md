# Hobby Clínica e Pet Shop

Site da clínica veterinária, banho e tosa e pet shop, com agendamento online e painel administrativo.
Os agendamentos são salvos num banco **MySQL** por uma API em **PHP**.

## Como rodar no XAMPP

1. **Copie a pasta do site** para `C:\xampp\htdocs\hobby`
   (o `index.html` precisa ficar direto dentro de `hobby`).
2. Abra o **XAMPP Control Panel** e clique em **Start** no **Apache** e no **MySQL**.
3. **Crie o banco:** abra `http://localhost/phpmyadmin` › aba **Importar** ›
   **Escolher arquivo** › selecione `sql/hobby_clinica.sql` › clique em **Importar** (no fim da página).
   Isso cria o banco `hobby_clinica`, as tabelas e o login do painel.
4. **Abra o site:** `http://localhost/hobby/`
5. **Painel admin:** `http://localhost/hobby/admin.html` (ou o link "Área do admin" no topo do site)
   - E-mail: `admin@hobby.com`
   - Senha: `admin123`
   - Depois de entrar, clique em **Trocar senha** no menu da esquerda.

Pronto: o que for agendado pelo site aparece no painel e fica gravado no banco.
Para ver os dados direto no banco: phpMyAdmin › `hobby_clinica` › tabela `agendamentos`.

> Sempre abra pelo endereço `http://localhost/...`. Se abrir o arquivo com dois cliques
> (`file:///C:/...`), o PHP não roda e o site entra no **modo demonstração**.

## Os dois modos

| Onde está aberto | Modo | Onde os agendamentos ficam |
|---|---|---|
| XAMPP (`http://localhost/hobby`) | Servidor | No banco MySQL, para todo mundo |
| GitHub Pages ou arquivo aberto direto | Demonstração | Só no navegador de quem usou |

O site descobre sozinho em qual modo está. No modo demonstração, o painel mostra um aviso
amarelo e a senha é `admin123` (sem e-mail).

## Problemas comuns

| O que aparece | O que fazer |
|---|---|
| "O PHP está funcionando, mas o banco não conectou" | Ligue o **MySQL** no XAMPP e importe o `sql/hobby_clinica.sql`. |
| O MySQL não inicia (porta 3306 ocupada) | No XAMPP: **Config** do MySQL › `my.ini` › troque `port=3306` por `3307`. Depois troque `DB_PORTA` em `api/config.php` para `3307`. |
| Você colocou senha no usuário `root` do MySQL | Escreva a senha em `DB_SENHA` no `api/config.php`. |
| "Erro no servidor" | Veja o detalhe em `C:\xampp\apache\logs\error.log` (linhas que começam com `[Hobby API]`). |
| Esqueceu a senha do painel | Importe de novo o `sql/hobby_clinica.sql` **depois** de apagar a linha do admin na tabela `usuarios` (phpMyAdmin › `usuarios` › Apagar). A senha volta a ser `admin123`. |

## Estrutura

```
index.html, pagina1-3.html, banho-tosa.html, loja.html, carrinho.html, checkout.html, privacidade.html
admin.html          painel administrativo
agenda.js           agendamento do site e dados do painel (fala com a API ou usa o navegador)
admin.js            painel: agenda dia/semana/mês, arrastar e soltar, seleção em massa, clientes
validacao.js        máscaras e validação (telefone, CPF, CEP, cartão)
api/                API em PHP
  config.php          conexão com o banco e regras de validação
  status.php          o site usa para saber se o PHP e o banco estão funcionando
  horarios.php        horários livres (público, sem dados de clientes)
  agendar.php         pedido de horário feito pelo site
  agendamentos.php    listar, criar, editar, mover, mudar status e excluir (só admin logado)
  auth.php            login, logout e troca de senha
sql/hobby_clinica.sql  cria o banco, as tabelas e o login do admin
```

## Segurança (o que já existe)

- Senha do painel guardada com `password_hash` (nunca em texto puro).
- Login por sessão do PHP; toda gravação exige o cabeçalho `X-Requested-With`, o que bloqueia formulários forjados de outros sites.
- O servidor valida tudo de novo (CPF, telefone, horário, expediente) e não confia só no navegador.
- O próprio banco impede dois atendimentos na mesma agenda, no mesmo horário (coluna `trava` com índice único).
- A lista de horários livres é pública, mas não mostra nome, telefone nem CPF de ninguém.
- Campo-isca invisível no formulário do site contra robôs.

O carrinho e a compra da loja continuam fictícios (ficam só no navegador).
