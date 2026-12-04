import { useNavigate } from "react-router-dom";
import "./../styles/notfound.css"

export default function NotFound() {
    const navigate = useNavigate();

    const voltarAoInicio = () => {
        navigate("/");
    };

    return (
        <div className="notfound-container">
            <div className="notfound-content">
                <div className="notfound-icon" aria-hidden="true">
                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                </div>
                <h1 className="notfound-title">Página não encontrada</h1>
                <p className="notfound-message">
                    Oops! Parece que você acessou um endereço que não existe.<br />
                    Verifique a URL ou volte para a página inicial.
                </p>
                <button className="notfound-btn" onClick={voltarAoInicio}>
                    <span>Voltar ao início</span>
                </button>
            </div>
        </div>
    )
}