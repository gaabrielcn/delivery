-- Fotos guardadas no próprio banco: o catálogo é pequeno e assim não depende de outro serviço.
CREATE TABLE produto_foto (
    produto_id     BIGINT        PRIMARY KEY REFERENCES produto (id),
    conteudo       BYTEA         NOT NULL,
    tipo           VARCHAR(40)   NOT NULL,
    atualizado_em  TIMESTAMP WITH TIME ZONE NOT NULL
);
