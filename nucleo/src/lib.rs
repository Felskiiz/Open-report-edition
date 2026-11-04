//! Núcleo do Open Fast Report, compartilhado pelas duas interfaces (web em `src/` e Freya em
//! `freya/`): modelo do relatório, leitura e gravação de .fr3, herança e acesso a banco.
pub mod db;
pub mod fr3;
pub mod fr3_import;
pub mod heranca;
pub mod model;
pub mod sql;
