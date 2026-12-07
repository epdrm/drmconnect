
import { supabase } from "../supabase/supabase"

const TAMANHO_MAXIMO = 5 * 1024 * 1024

const TIPOS_PERMITIDOS = ["image/png", "image/jpeg"]

function sanitizarNome(nome) {
    return nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-")
        .replace(/[^a-zA-Z0-9._-]/g, "")
        .replace(/-+/g, "-")
}

export async function envImagensStorage(nomeDobalde, arquivo) {
    if (!arquivo) return null

    // verifica o tipo do arquivo
    if (!TIPOS_PERMITIDOS.includes(arquivo.type)) {
        throw new Error("Formato inválido! Envie uma imagem PNG ou JPG.")
    }

    // verifica o tamanho máximo de 5 MB
    if (arquivo.size > TAMANHO_MAXIMO) {
        throw new Error("Imagem muito grande! O tamanho máximo permitido é 5 MB.")
    }

    // sanitiza o nome original
    const nomeSanitizado = sanitizarNome(arquivo.name)

    if (!nomeSanitizado) {
        throw new Error("Nome de arquivo inválido.")
    }

    // cria um nome único para o arquivo
    const fileName = `${Date.now()}-${nomeSanitizado}`

    // envia a imagem para o Supabase Storage
    const { error } = await supabase.storage
        .from(nomeDobalde)
        .upload(fileName, arquivo, {
            contentType: arquivo.type
        })

    if (error) {
        console.error(error)
        throw new Error("Não foi possível enviar a imagem. Tente novamente.")
    }

    // busca a URL pública da imagem
    const { data: publicUrlData } = supabase.storage
        .from(nomeDobalde)
        .getPublicUrl(fileName)

    return publicUrlData.publicUrl
}
