package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.Bairro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface BairroRepository extends JpaRepository<Bairro, Long> {

    @Query("select b from Bairro b join fetch b.regiao where b.chave = :chave")
    Optional<Bairro> buscarPorChave(String chave);

    @Query("select b from Bairro b join fetch b.regiao r where r.atendida = true order by b.nome")
    List<Bairro> listarAtendidos();
}
