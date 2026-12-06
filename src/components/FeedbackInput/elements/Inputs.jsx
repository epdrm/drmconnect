export default function Inputs({ funcaoTitulo, estadoTitulo, funcaoDescricao, esatadoDescricao }) {
    return (
        <div className="inputsFeedback">
            <div className="titulo">
                <input 
                    aria-label="Título do seu feedback" 
                    value={estadoTitulo} 
                    type="text" 
                    placeholder="Título" 
                    onChange={e => funcaoTitulo(e.target.value)}
                />
            </div>

            <div className="areaDoTextarea">
                <label htmlFor="descricao-feedback">Deixe seu comentário</label>
                <textarea 
                    id="descricao-feedback"
                    value={esatadoDescricao} 
                    placeholder="O que podemos melhorar?" 
                    onChange={e => funcaoDescricao(e.target.value)}
                ></textarea>
            </div>
        </div>
    )
}
