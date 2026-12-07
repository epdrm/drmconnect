
import { useState, useEffect, useRef } from "react"
import { supabase } from "../supabase/supabase"
import { useNavigate, Link, useParams } from "react-router-dom"
import { envImagensStorage } from "../services/uploadImages"
import { ImageUp, FileText, Heart, Trash2, ExternalLink, LogOut } from "lucide-react"
import Navbar from "../layout/Navbar"
import { CornerDownLeft } from "lucide-react"
import "../styles/perfil.css"

const LIMITE_SOBRE_MIM = 300
const SERIES = ["1º Ano", "2º Ano", "3º Ano"]

export default function PaginaDeUsuario() {
    const irPara = useNavigate()
    const { id } = useParams()

    const ehMeuPerfil = !id

    const [carregando, setCarregando] = useState(true)
    const [naoEncontrado, setNaoEncontrado] = useState(false)

    const [mudarNome, setMudarNome] = useState(false)
    const [nome, setNome] = useState("")
    const [urlImg, setUrlImg] = useState(null)
    const [img, setImg] = useState(null)
    const [serie, setSerie] = useState("")
    const [sobreMim, setSobreMim] = useState("")

    const [posts, setPosts] = useState([])
    const [confirmandoId, setConfirmandoId] = useState(null)
    const [saindoId, setSaindoId] = useState(null)

    // Referências para acessibilidade do modal
    const modalEdicaoRef = useRef(null)
    const botaoAnteriorRef = useRef(null)

    const totalCurtidas = posts.reduce(
        (soma, p) => soma + (p.curtidas || 0),
        0
    )

    // Buscar informações do usuário
    useEffect(() => {
        async function buscarUser() {
            setCarregando(true)
            setNaoEncontrado(false)

            const { data: { user }, error } = await supabase.auth.getUser()

            if (error || !user) {
                alert("algo deu errado, tente novamente mais tarde!")
                setCarregando(false)
                return
            }

            let idDoDono = user.id

            if (id) {
                if (id === user.id) {
                    irPara("/home/seuUser", { replace: true })
                    return
                }

                idDoDono = id

                const { data: perfil, error: erroPerfil } = await supabase
                    .from("profiles")
                    .select("nome, avatar_url, serie, sobre_mim")
                    .eq("id", id)
                    .maybeSingle()

                if (erroPerfil) {
                    console.error(erroPerfil)
                }

                if (erroPerfil || !perfil) {
                    setNaoEncontrado(true)
                    setCarregando(false)
                    return
                }

                setNome(perfil.nome || "")
                setUrlImg(perfil.avatar_url)
                setSerie(perfil.serie || "")
                setSobreMim(perfil.sobre_mim || "")
            } else {
                const nomeDeUsuario = user.user_metadata?.full_name || ""
                setNome(nomeDeUsuario)

                const avatar = user.user_metadata?.avatar_url
                setUrlImg(avatar)

                setSerie(user.user_metadata?.serie || "")
                setSobreMim(user.user_metadata?.sobre_mim || "")
            }

            // Buscar posts do usuário
            const { data: meusPosts, error: erroPosts } = await supabase
                .from("posts")
                .select("id, description, imagens, curtidas, create_at")
                .eq("id_user", idDoDono)
                .order("create_at", { ascending: false })

            if (erroPosts) {
                console.error(erroPosts)
            } else {
                setPosts(meusPosts)
            }

            setCarregando(false)
        }

        buscarUser()
    }, [id])

    // Editar perfil
    async function editar() {
        const res = await supabase.auth.updateUser({
            data: {
                full_name: nome,
                serie: serie,
                sobre_mim: sobreMim
            }
        })

        if (res.error) {
            alert("mudaça n funcionou")
        } else {
            if (img !== null) {
                const imgUrl = await envImagensStorage("perfilFotoDefault", img)

                const res = await supabase.auth.updateUser({
                    data: {
                        avatar_url: imgUrl
                    }
                })

                if (res.error) {
                    alert("Não foi possível atualizar a foto")
                    return
                }

                setUrlImg(imgUrl)
                alert("Edição Feito")
                setMudarNome(false)
                irPara("/home")
            } else {
                alert("nome alterado")
                setMudarNome(false)
                irPara("/home")
            }
        }
    }

    // Excluir post
    async function excluirPost(id) {
        const { data, error } = await supabase
            .from("posts")
            .delete()
            .eq("id", id)
            .select()

        if (error || !data || data.length === 0) {
            alert("não foi possível excluir o post")
            return
        }

        setConfirmandoId(null)
        setSaindoId(id)

        setTimeout(() => {
            setPosts(anteriores =>
                anteriores.filter(p => p.id !== id)
            )
        }, 300)
    }

    // Sair da conta
    async function sair() {
        const { error } = await supabase.auth.signOut()

        if (error) {
            alert("Algo deu errado, tente novamnete")
            return
        }

        irPara("/", { replace: true })
    }

    // Acessibilidade do modal de edição
    useEffect(() => {
        if (!mudarNome) return

        // Guarda o elemento que abriu o modal
        botaoAnteriorRef.current = document.activeElement

        const modal = modalEdicaoRef.current

        // Bloqueia a rolagem da página
        const scrollBarWidth =
            window.innerWidth - document.documentElement.clientWidth

        const overflowAnterior = document.body.style.overflow
        const paddingAnterior = document.body.style.paddingRight

        document.body.style.overflow = "hidden"
        document.body.style.paddingRight = `${scrollBarWidth}px`

        // Busca apenas elementos visíveis e habilitados
        function buscarElementosFocaveis() {
            return Array.from(
                modal.querySelectorAll(
                    'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
                )
            ).filter(elemento => {
                return elemento.getClientRects().length > 0
            })
        }

        // Coloca o foco no campo de nome
        const primeiroCampo = modal.querySelector("#nome-perfil")
        primeiroCampo?.focus()

        function controlarTeclado(e) {
            if (e.key === "Escape") {
                e.preventDefault()
                setMudarNome(false)
                return
            }

            if (e.key === "Tab") {
                const elementos = buscarElementosFocaveis()

                if (elementos.length === 0) {
                    e.preventDefault()
                    modal.focus()
                    return
                }

                const primeiroElemento = elementos[0]
                const ultimoElemento = elementos[elementos.length - 1]

                if (
                    e.shiftKey &&
                    (
                        document.activeElement === primeiroElemento ||
                        !modal.contains(document.activeElement)
                    )
                ) {
                    e.preventDefault()
                    ultimoElemento.focus()
                } else if (
                    !e.shiftKey &&
                    (
                        document.activeElement === ultimoElemento ||
                        !modal.contains(document.activeElement)
                    )
                ) {
                    e.preventDefault()
                    primeiroElemento.focus()
                }
            }
        }

        document.addEventListener("keydown", controlarTeclado)

        return () => {
            document.removeEventListener("keydown", controlarTeclado)

            document.body.style.overflow = overflowAnterior
            document.body.style.paddingRight = paddingAnterior

            // Devolve o foco ao botão que abriu o modal
            if (botaoAnteriorRef.current?.isConnected) {
                botaoAnteriorRef.current.focus()
            }
        }
    }, [mudarNome])

    // Enquanto carrega
    if (carregando) {
        return (
            <div className="container-perfil">
                <Navbar />
                <span
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        textAlign: "center"
                    }}
                >
                    carregando...
                </span>
            </div>
        )
    }

    // Perfil não encontrado
    if (naoEncontrado) {
        return (
            <div className="container-perfil">
                <Navbar />

                <div className="perfil-conteudo">
                    <section className="perfil-card ativ-vazia">
                        <h3>Perfil não encontrado</h3>
                        <p>Esse usuário não existe ou foi removido.</p>

                        <button onClick={() => irPara("/home")}>
                            Voltar para o início
                        </button>
                    </section>
                </div>
            </div>
        )
    }

    return (
        <div className="container-perfil">
            <Navbar />

            <div className="perfil-conteudo">
                <section className="perfil-card perfil-topo">
                    {urlImg
                        ? (
                            <img
                                src={urlImg}
                                id="imagem-do-perfil"
                                alt="Foto de perfil"
                            />
                        )
                        : (
                            <div
                                id="imagem-do-perfil"
                                className="avatar-vazio"
                            >
                                {nome.charAt(0).toUpperCase()}
                            </div>
                        )
                    }

                    <div className="perfil-info">
                        <div className="perfil-nome">
                            <h3>
                                <span>{nome}</span>
                            </h3>

                            {serie && (
                                <span className="perfil-serie">
                                    {serie}
                                </span>
                            )}
                        </div>

                        {ehMeuPerfil && (
                            <div className="perfil-botoes">
                                <button onClick={() => setMudarNome(true)}>
                                    Editar
                                </button>

                                <button className="perfil-sair" onClick={sair}>
                                    <LogOut size={14} />
                                    Sair
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="perfil-stats">
                        <div className="perfil-posts">
                            <strong>{posts.length}</strong>
                            <span>
                                {posts.length === 1 ? "POST" : "POSTS"}
                            </span>
                        </div>

                        <div className="perfil-posts">
                            <strong>{totalCurtidas}</strong>
                            <span>CURTIDAS</span>
                        </div>
                    </div>
                </section>

                <div className="perfil-colunas">
                    <aside className="perfil-card perfil-sobre">
                        <h2>
                            <FileText size={18} />
                            Sobre mim
                        </h2>

                        <p>
                            {sobreMim ||
                                (ehMeuPerfil
                                    ? "Nada por aqui ainda. Clique em Editar para escrever algo sobre você."
                                    : "Esse usuário ainda não escreveu nada."
                                )
                            }
                        </p>
                    </aside>

                    <section className="perfil-atividade">
                        <h2>
                            Atividade
                            <span className="contador-aba">
                                {posts.length}
                            </span>
                        </h2>

                        {posts.length === 0 && (
                            <div className="ativ-vazia">
                                <h3>
                                    {ehMeuPerfil
                                        ? "Você ainda não publicou nada"
                                        : "Esse usuário ainda não publicou nada"
                                    }
                                </h3>

                                {ehMeuPerfil && (
                                    <p>
                                        Os posts que você fizer aparecem aqui,
                                        e você pode excluir quando quiser.
                                    </p>
                                )}

                                {ehMeuPerfil && (
                                    <button onClick={() => irPara("/home")}>
                                        Escrever um post
                                    </button>
                                )}
                            </div>
                        )}

                        {posts.map(item => (
                            <div
                                key={item.id}
                                className={`ativ-slot${saindoId === item.id ? " saindo" : ""}${confirmandoId === item.id ? " confirmando" : ""}`}
                            >
                                <div className="ativ-dentro">
                                    <article className="ativ-post">
                                        <div className="ativ-corpo">
                                            <div>
                                                <span className="ativ-data">
                                                    {new Date(item.create_at).toLocaleDateString(
                                                        "pt-BR",
                                                        {
                                                            day: "2-digit",
                                                            month: "short",
                                                            year: "numeric"
                                                        }
                                                    )}
                                                </span>

                                                <p>{item.description}</p>
                                            </div>

                                            {item.imagens && (
                                                <img
                                                    className="ativ-thumb"
                                                    src={item.imagens}
                                                    alt=""
                                                />
                                            )}
                                        </div>

                                        <div className="ativ-rodape">
                                            <span className="ativ-meta">
                                                <Heart size={14} />
                                                {item.curtidas || 0}
                                            </span>

                                            {confirmandoId === item.id ? (
                                                <div className="ativ-acoes">
                                                    <span>
                                                        Excluir este post?
                                                    </span>

                                                    <button
                                                        className="ativ-btn"
                                                        onClick={() => setConfirmandoId(null)}
                                                    >
                                                        Cancelar
                                                    </button>

                                                    <button
                                                        className="ativ-btn ativ-confirmar"
                                                        onClick={() => excluirPost(item.id)}
                                                    >
                                                        Excluir
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="ativ-acoes">
                                                    <Link
                                                        className="ativ-btn"
                                                        to={`/feed/${item.id}`}
                                                    >
                                                        <ExternalLink size={14} />
                                                        Ver post
                                                    </Link>

                                                    {ehMeuPerfil && (
                                                        <button
                                                            className="ativ-btn ativ-excluir"
                                                            onClick={() => setConfirmandoId(item.id)}
                                                        >
                                                            <Trash2 size={14} />
                                                            Excluir
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                </div>
                            </div>
                        ))}
                    </section>
                </div>
            </div>

            {/* Modal de edição de perfil */}
            {mudarNome && (
                <div
                    className="edicao-de-perfil"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setMudarNome(false)
                        }
                    }}
                >
                    <div
                        className="prin"
                        ref={modalEdicaoRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-edicao"
                        tabIndex={-1}
                    >
                        <h2 id="titulo-edicao">
                            Editar perfil
                        </h2>

                        <label
                            htmlFor="imagem-envio"
                            style={{ cursor: "pointer" }}
                        >
                            <ImageUp />
                            <br />
                            Escolher Foto De Perfil
                        </label>

                        <input
                            id="imagem-envio"
                            type="file"
                            accept="image/png,image/jpeg"
                            onChange={e => setImg(e.target.files[0])}
                            style={{ display: "none" }}
                        />

                        <br />

                        <label htmlFor="nome-perfil">
                            Nome
                        </label>

                        <input
                            id="nome-perfil"
                            type="text"
                            value={nome}
                            onChange={e => setNome(e.target.value)}
                        />

                        <br />

                        <label htmlFor="serie-perfil">
                            Série
                        </label>

                        <select
                            id="serie-perfil"
                            value={serie}
                            onChange={e => setSerie(e.target.value)}
                        >
                            <option value="">
                                Selecione sua série
                            </option>

                            {SERIES.map(s => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>

                        <br />

                        <label htmlFor="sobre-perfil">
                            Sobre mim
                        </label>

                        <textarea
                            id="sobre-perfil"
                            maxLength={LIMITE_SOBRE_MIM}
                            value={sobreMim}
                            onChange={e => setSobreMim(e.target.value)}
                            placeholder="Escreva um pouco sobre você"
                        />

                        <span className="contador">
                            {sobreMim.length}/{LIMITE_SOBRE_MIM}
                        </span>

                        <br />

                        <button
                            type="button"
                            onClick={editar}
                        >
                            Alterar
                        </button>

                        <br />

                        <button
                            type="button"
                            onClick={() => setMudarNome(false)}
                            style={{ margin: "10px" }}
                            aria-label="Fechar edição de perfil"
                        >
                            <CornerDownLeft />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
