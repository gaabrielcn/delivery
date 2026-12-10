package br.com.deliverymds.api.web.dto;

import br.com.deliverymds.api.dominio.Categoria;

public record CategoriaResponse(Long id, String nome, int ordem, boolean ativa) {
    public static CategoriaResponse de(Categoria c) {
        return new CategoriaResponse(c.getId(), c.getNome(), c.getOrdem(), c.isAtiva());
    }
}
