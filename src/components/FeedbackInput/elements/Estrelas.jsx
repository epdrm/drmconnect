
import { Angry, Frown, Meh, Smile, Laugh } from "lucide-react"

export default function Estrelas({ funcao }) {
    const avaliacoes = [
        { id: "estrela1", nota: 1, texto: "Muito ruim", Icone: Angry },
        { id: "estrela2", nota: 2, texto: "Ruim", Icone: Frown },
        { id: "estrela3", nota: 3, texto: "Regular", Icone: Meh },
        { id: "estrela4", nota: 4, texto: "Bom", Icone: Smile },
        { id: "estrela5", nota: 5, texto: "Ótimo", Icone: Laugh }
    ]

    return (
        <div className="estrelas">
            <fieldset style={{ border: "none", padding: 0 }}>
                <legend>Avalie sua experiência:</legend>

                <div style={{ display: "flex", justifyContent: "center", margin: "10px 0" }}>
                    {avaliacoes.map(({ id, nota, texto, Icone }) => (
                        <div key={id}>
                            <input
                                type="radio"
                                name="estrelas"
                                id={id}
                                value={nota}
                                onChange={() => funcao(nota)}
                                className="estrela-checkbox"
                            />

                            <label htmlFor={id} className={`estrela-label${nota}`}>
                                <Icone size={40} aria-hidden="true" />
                                <span>{texto}</span>
                            </label>
                        </div>
                    ))}
                </div>
            </fieldset>
        </div>
    )
}
