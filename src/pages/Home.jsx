
import { useEffect, useState, useRef } from "react"
import { supabase } from "../supabase/supabase"
import { envImagensStorage } from "../services/uploadImages"
import { useNavigate, Link } from "react-router-dom"
import iconImagem from "./../assets/iconImagem.png"
import "./../styles/home.css"
import { buscarImagem } from "../services/sercheAvatar"
import PostComunidade from "../components/PostComunidade"
import AcoesPost from "../components/AcoesPost"
import Sidebar from "../layout/Sidebar"
import Navbar from "../layout/Navbar"
import { ChevronLeft } from "lucide-react"
import Noticias from "../layout/Noticias"
import useMediaQuery, { TELA_SEM_COLUNA_NOTICIAS } from "../components/hooks/useMediaQuery"

export default function Home() {
  const [posts, setPosts] = useState([])
  const [descricao, setDescricao] = useState("")
  const [img, setImg] = useState(null)
  const [fotoDoPerfil, setFotoDoPerfil] = useState("")
  const textareaRef = useRef(null)

  const [pagina, setPagina] = useState(0)
  const [carregamento, setCarregamento] = useState(false)
  const [temMais, setTemMais] = useState(true)

  const [idPostReport, setIdPostReport] = useState("")
  const [motivoReport, setMotivoReport] = useState("")
  const [modalReport, setModalReport] = useState(false)

  const modalReportRef = useRef(null)
  const botaoAnteriorRef = useRef(null)
  const botaoReportRef = useRef(null)

  const irPara = useNavigate()
  const telaPequena = useMediaQuery(TELA_SEM_COLUNA_NOTICIAS)

  async function buscarPosts(estaPagina) {
    setCarregamento(true)

    const comeca = estaPagina * 10
    const ate = comeca + 10 - 1

    const res = await supabase
      .from("posts")
      .select("*")
      .order("create_at", { ascending: false })
      .range(comeca, ate)

    if (res.error) {
      alert("olha o console")
      console.error(res.error)
    } else {
      if (res.data.length < 10) {
        setTemMais(false)
      }

      setPosts((postAnteriores) => {
        const postFiltro = res.data.filter((novoPost) => {
          const jaExiste = postAnteriores.some(
            (postAntigo) => postAntigo.id === novoPost.id
          )

          const estaBloqueado =
            localStorage.getItem(`block_${novoPost.id}`) !== null

          return !jaExiste && !estaBloqueado
        })

        return [...postAnteriores, ...postFiltro]
      })
    }

    setCarregamento(false)
  }

  async function desFazerLogin() {
    const res = supabase.auth.signOut()
  }

  
async function criarPost() {
  if (!descricao.trim()) {
    alert("escreva algo")
    return
  }

  try {
    let imgUrlLocal = await envImagensStorage("imagens-posts", img)

    const {
      data: { user },
      error
    } = await supabase.auth.getUser()

    if (!user || error) {
      alert("usuário não logado!!")
      return
    }

    const usuarioNome =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.user_metadata?.display_name ||
      "???"

    const avatar = user.user_metadata?.avatar_url || null

    const res = await supabase
      .from("posts")
      .insert({
        user: usuarioNome,
        description: descricao,
        imagens: imgUrlLocal,
        id_user: user.id,
        avatar
      })
      .select()

    if (res.error) {
      throw res.error
    }

    if (res.data) {
      setPosts((postAnteriores) => [
        res.data[0],
        ...postAnteriores
      ])

      setImg(null)
      setDescricao("")
      document.getElementById("input-file").value = ""
    }
  } catch (error) {
    console.error(error)
    alert(error.message || "Não foi possível criar a publicação.")
  }
}
 

  const verMais = () => {
    if (!carregamento && temMais) {
      setPagina((paginaAnterior) => paginaAnterior + 1)
    }
  }

  async function report() {
    if (motivoReport.trim() === "") {
      alert("digite o motivo!")
      return
    }

    const {
      data: { user },
      error
    } = await supabase.auth.getUser()

    if (error || !user) {
      alert("usuário não logado!")
      return
    }

    const res = await supabase
      .from("reports")
      .insert({
        id_post_report: idPostReport,
        id_user: user.id,
        motivo: motivoReport
      })

    if (res.error) {
      alert("algo deu errado " + res.error.message)
    } else {
      alert("obrigado por sua contribuição!")

      localStorage.setItem(`block_${idPostReport}`, idPostReport)

      setIdPostReport("")
      setModalReport(false)
      setMotivoReport("")

      window.location.reload()
    }
  }

  function fecharModalReport() {
    setModalReport(false)
  }

  useEffect(() => {
    if (!modalReport) return

   botaoAnteriorRef.current = document.activeElement

    const modal = modalReportRef.current

    const elementos = modal.querySelectorAll(
      'button, textarea, input, select, a[href], [tabindex]:not([tabindex="-1"])'
    )

    const primeiroElemento = elementos[0]
    const ultimoElemento = elementos[elementos.length - 1]

    primeiroElemento?.focus()

    function controlarTeclado(e) {
      if (e.key === "Escape") {
        e.preventDefault()
        fecharModalReport()
      }

      if (e.key === "Tab") {
        if (!primeiroElemento || !ultimoElemento) {
          e.preventDefault()
          modal.focus()
          return
        }

        if (e.shiftKey && document.activeElement === primeiroElemento) {
          e.preventDefault()
          ultimoElemento.focus()
        } else if (
          !e.shiftKey &&
          document.activeElement === ultimoElemento
        ) {
          e.preventDefault()
          primeiroElemento.focus()
        }
      }
    }

    document.addEventListener("keydown", controlarTeclado)

    return () => {
      document.removeEventListener("keydown", controlarTeclado)

      if (botaoAnteriorRef.current?.isConnected) {
        botaoAnteriorRef.current.focus()
      }
    }
  }, [modalReport])

  useEffect(() => {
    if (modalReport) {
      const scrollBarWidth =
        window.innerWidth - document.documentElement.clientWidth

      document.body.style.overflow = "hidden"
      document.body.style.paddingRight = `${scrollBarWidth}px`
    }

    return () => {
      document.body.style.overflow = ""
      document.body.style.paddingRight = ""
    }
  }, [modalReport])

  useEffect(() => {
    buscarPosts(pagina)

    async function carregarUrlAvatar() {
      const url = await buscarImagem()

      if (url == null || !url) {
        setFotoDoPerfil("https://placeholder.com")
      } else {
        setFotoDoPerfil(url)
      }
    }

    carregarUrlAvatar()
  }, [pagina])

  useEffect(() => {
    const textarea = textareaRef.current

    if (textarea) {
      textarea.style.height = "auto"
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }, [descricao])

  return (
    <div className="tudo-comunidade">
      <Navbar />

      <div className="home-layout">
        <div className="posts">
          <div className="form-post">
            <div className="form-text">
              <img src={fotoDoPerfil} alt="Foto do perfil" />

              <textarea
                maxLength={200}
                ref={textareaRef}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="O que você está pensando hoje?"
              />
            </div>

            <div className="form-envio">
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => setImg(e.target.files[0])}
                id="input-file"
                style={{ display: "none" }}
              />

              <label htmlFor="input-file">
                <img
                  src={iconImagem}
                  alt="Adicionar imagem"
                  style={{
                    width: "30px",
                    height: "30px",
                    cursor: "pointer"
                  }}
                />
              </label>

              <button onClick={criarPost}>postar</button>
            </div>
          </div>

          {posts.map((item, index) => (
            <div key={index} className="perguntas-home">
              <div className="postContainer">
                <Link to={`/feed/${item.id}`}>
                  <PostComunidade
                    user={item.user}
                    titulo={item.titulo}
                    conteudo={item.description}
                    imgs={item.imagens}
                    avatar={item.avatar}
                    idUser={item.id_user}
                  />
                  <br />
                </Link>

                <AcoesPost
                  idP={item.id}
                  quantidadeDeCurtidas={item.curtidas}
                  modalReport={(valor) => {
                    if (valor) {
                      setModalReport(true)
                    }
                  }}
                  funcaoDeEnviarId={(id) => {
                    setIdPostReport(id)
                  }}
                  botaoReportRef={botaoReportRef}
                />
              </div>
            </div>
          ))}

          {carregamento && <p>Carregando posts...</p>}

          {modalReport && (
            <div
              className="modalReport"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                  fecharModalReport()
                }
              }}
            >
              <div
                className="prinReport"
                ref={modalReportRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-denuncia"
                tabIndex={-1}
              >
                <button
                  id="reportbtn"
                  type="button"
                  onClick={fecharModalReport}
                  aria-label="Fechar denúncia"
                >
                  <ChevronLeft />
                </button>

                <br />

                <h1 id="titulo-denuncia">
                  Descreva sua Denúncia
                </h1>

                <textarea
                  className="input-motivo"
                  value={motivoReport}
                  onChange={(e) => setMotivoReport(e.target.value)}
                  aria-label="Motivo da denúncia"
                />

                <br />

                <button type="button" onClick={report}>
                  Enviar
                </button>
              </div>
            </div>
          )}

          {temMais && !carregamento && (
            <button onClick={verMais} style={{ cursor: "pointer" }}>
              Carregar mais
            </button>
          )}

          {!temMais && <p style={{ color: "gray" }}></p>}
        </div>

        {!telaPequena && <Noticias />}
      </div>
    </div>
  )
}
