/* ============================================================
   SGB • SISTEMA DE CONTROLE ADMINISTRATIVO
   BFE • SCRIPT PRINCIPAL
   PARTE 1/2
   ============================================================ */

"use strict";

/* ============================================================
   CONFIGURAÇÕES
   ============================================================ */

/*
 * LOGIN:
 * Não existe mais usuário/senha fixa.
 *
 * A conta criada pelo usuário fica registrada no navegador
 * e, posteriormente, qualquer usuário/senha com pelo menos
 * 4 caracteres poderá entrar.
 */

const STORAGE_MEMBERS = "sgb_bfe_members";
const STORAGE_LOGIN = "sgb_bfe_logged";
const STORAGE_ACCOUNT = "sgb_bfe_account";
const STORAGE_SIDEBAR = "sgb_bfe_sidebar";

const MIN_LOGIN_LENGTH = 4;

let membros = [];
let membroVisualizadoId = null;
let membroEditandoId = null;
let categoriaAtual = null;


/* ============================================================
   REGRAS DAS CATEGORIAS
   ============================================================ */

const CATEGORIAS = {

    "Candidato": {
        sigla: "CANDT",
        meta: 6.5,
        unidade: "horas",
        descricao: "6,5 horas de patrulhamento semanal."
    },

    "Praças": {
        sigla: "PR",
        meta: 5,
        unidade: "horas",
        descricao: "5 horas de patrulhamento semanal."
    },

    "Graduados": {
        sigla: "GD",
        meta: 4,
        unidade: "horas",
        descricao: "4 horas de patrulhamento semanal."
    },

    "Oficiais": {
        sigla: "OF",
        meta: 7,
        unidade: "tafs",
        descricao: "7 TAFs na semana. Opcional: 3 horas de patrulha."
    },

    "Generais": {
        sigla: "GEN",
        meta: 5,
        unidade: "tafs",
        descricao: "5 TAFs na semana. Alternativa: 2 horas de patrulha."
    },

    "Supervisor": {
        sigla: "SUP",
        meta: 3,
        unidade: "tafs",
        descricao: "3 TAFs na semana. Alternativa: 1 hora de patrulha + 2 TAFs."
    }

};


const ORDEM_CATEGORIAS = [
    "Candidato",
    "Praças",
    "Graduados",
    "Oficiais",
    "Generais",
    "Supervisor"
];


/* ============================================================
   ATIVIDADES PERMITIDAS
   ============================================================ */

const ATIVIDADES = [
    "PVP",
    "Parkour",
    "Ranqueado",
    "Operação",
    "Patrulhamento"
];


/* ============================================================
   INICIALIZAÇÃO
   ============================================================ */

document.addEventListener("DOMContentLoaded", async () => {

    await carregarDados();

    configurarLogin();
    configurarSenha();
    configurarCadastro();
    configurarNavegacao();
    configurarSidebar();
    configurarMembros();
    configurarModal();
    configurarFiltros();
    configurarLogout();
    configurarAval();
    configurarData();

    atualizarDashboard();
    atualizarMembros();
    atualizarInatividade();
    atualizarCotas();

    verificarLogin();

});


/* ============================================================
   SUPABASE • BANCO ONLINE COMPARTILHADO
   ============================================================ */

const SUPABASE_URL = "https://hewitrngcansfeycakfo.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_ACfSeKe7NbqpnK_1kNe8Kg_3gkNpcKX";

const SUPABASE_MEMBERS_TABLE = "membros";

let supabaseClient = null;
let supabaseInicializado = false;


function carregarBibliotecaSupabase() {

    return new Promise((resolve, reject) => {

        if (
            window.supabase &&
            typeof window.supabase.createClient === "function"
        ) {
            resolve();
            return;
        }


        const existente =
            document.querySelector(
                'script[data-sgb-supabase="true"]'
            );


        if (existente) {

            existente.addEventListener(
                "load",
                resolve,
                { once: true }
            );

            existente.addEventListener(
                "error",
                reject,
                { once: true }
            );

            return;
        }


        const script =
            document.createElement("script");


        script.src =
            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";


        script.async = true;

        script.dataset.sgbSupabase =
            "true";


        script.onload =
            () => resolve();


        script.onerror =
            () =>
                reject(
                    new Error(
                        "Não foi possível carregar o Supabase."
                    )
                );


        document.head.appendChild(
            script
        );

    });

}


async function inicializarSupabase() {

    if (
        supabaseInicializado &&
        supabaseClient
    ) {
        return supabaseClient;
    }


    try {

        await carregarBibliotecaSupabase();


        if (
            !window.supabase ||
            typeof window.supabase.createClient !==
                "function"
        ) {

            throw new Error(
                "Biblioteca do Supabase indisponível."
            );

        }


        supabaseClient =
            window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_PUBLISHABLE_KEY
            );


        supabaseInicializado = true;


        return supabaseClient;

    } catch (erro) {

        console.error(
            "Erro ao inicializar o Supabase:",
            erro
        );


        supabaseClient = null;

        supabaseInicializado = false;


        return null;

    }

}


function obterUsuarioAtual() {

    try {

        return (
            sessionStorage.getItem(
                "sgb_bfe_current_user"
            ) ||
            "Sistema"
        );

    } catch (erro) {

        return "Sistema";

    }

}


function membroParaBanco(
    membro
) {

    return {

        id:
            String(
                membro.id
            ),

        roblox:
            membro.roblox ||
            "",

        discord:
            membro.discord ||
            "",

        rank:
            membro.rank ||
            "",

        categoria:
            membro.rank ||
            "",

        last_event:
            membro.lastEvent ||
            "",

        last_event_date:
            membro.lastEventDate ||
            null,

        event_type:
            membro.eventType ||
            "",

        inactive_days:
            Number(
                membro.inactiveDays
            ) || 0,

        has_aval:
            membro.hasAval ||
            "nao",

        aval_time:
            membro.avalTime ||
            "",

        has_warning:
            membro.hasWarning ||
            "nao",

        quota_completed:
            Number(
                membro.quotaCompleted
            ) || 0,

        quota_unit:
            membro.quotaUnit ||
            "horas",

        quota_status:
            membro.quotaStatus ||
            "pendente",

        status:
            membro.status ||
            "",

        observacoes:
            membro.observacoes ||
            "",

        cadastrado_por:
            membro.cadastradoPor ||
            obterUsuarioAtual(),

        criado_em:
            membro.criadoEm ||
            new Date().toISOString(),

        atualizado_em:
            new Date().toISOString()

    };

}


function bancoParaMembro(
    registro
) {

    return {

        id:
            String(
                registro.id
            ),

        roblox:
            registro.roblox ||
            "",

        discord:
            registro.discord ||
            "",

        rank:
            registro.rank ||
            registro.categoria ||
            "",

        lastEvent:
            registro.last_event ||
            "",

        lastEventDate:
            registro.last_event_date ||
            "",

        eventType:
            registro.event_type ||
            "",

        inactiveDays:
            Number(
                registro.inactive_days
            ) || 0,

        hasAval:
            registro.has_aval ||
            "nao",

        avalTime:
            registro.aval_time ||
            "",

        hasWarning:
            registro.has_warning ||
            "nao",

        quotaCompleted:
            Number(
                registro.quota_completed
            ) || 0,

        quotaUnit:
            registro.quota_unit ||
            "horas",

        quotaStatus:
            registro.quota_status ||
            "pendente",

        status:
            registro.status ||
            "",

        observacoes:
            registro.observacoes ||
            "",

        cadastradoPor:
            registro.cadastrado_por ||
            "",

        criadoEm:
            registro.criado_em ||
            new Date().toISOString(),

        atualizadoEm:
            registro.atualizado_em ||
            ""

    };

}


async function carregarMembrosDoSupabase() {

    const client =
        await inicializarSupabase();


    if (!client) {

        throw new Error(
            "Supabase não foi inicializado."
        );

    }


    const resultado =
        await client
            .from(
                SUPABASE_MEMBERS_TABLE
            )
            .select("*")
            .order(
                "criado_em",
                {
                    ascending: true
                }
            );


    if (resultado.error) {

        throw resultado.error;

    }


    return Array.isArray(
        resultado.data
    )

        ? resultado.data.map(
            bancoParaMembro
        )

        : [];

}


async function migrarLocalParaSupabase() {

    const client =
        await inicializarSupabase();


    if (!client) {
        return false;
    }


    let dadosLocais =
        null;


    try {

        const bruto =
            localStorage.getItem(
                STORAGE_MEMBERS
            );


        if (bruto) {

            const parsed =
                JSON.parse(
                    bruto
                );


            if (
                Array.isArray(
                    parsed
                )
            ) {

                dadosLocais =
                    parsed;

            }

        }

    } catch (erro) {

        console.warn(
            "Não foi possível ler os dados locais:",
            erro
        );

    }


    if (
        !dadosLocais ||
        dadosLocais.length === 0
    ) {

        return false;

    }


    const existentes =
        await client
            .from(
                SUPABASE_MEMBERS_TABLE
            )
            .select("id")
            .limit(1);


    if (existentes.error) {

        throw existentes.error;

    }


    /*
     * Se o banco já possui dados,
     * não sobrescrevemos nada.
     */
    if (
        Array.isArray(
            existentes.data
        ) &&
        existentes.data.length > 0
    ) {

        return false;

    }


    const insercao =
        await client
            .from(
                SUPABASE_MEMBERS_TABLE
            )
            .upsert(
                dadosLocais.map(
                    membroParaBanco
                ),
                {
                    onConflict:
                        "id"
                }
            );


    if (insercao.error) {

        throw insercao.error;

    }


    return true;

}


/* ============================================================
   CARREGAR DADOS
   ============================================================ */

async function carregarDados() {

    try {

        const client =
            await inicializarSupabase();


        if (!client) {

            throw new Error(
                "Supabase indisponível."
            );

        }


        try {

            await migrarLocalParaSupabase();

        } catch (
            erroMigracao
        ) {

            console.warn(
                "Migração dos dados locais não realizada:",
                erroMigracao
            );

        }


        membros =
            await carregarMembrosDoSupabase();


        localStorage.setItem(
            STORAGE_MEMBERS,
            JSON.stringify(
                membros
            )
        );


        return;

    } catch (erro) {

        console.error(
            "Erro ao carregar membros do Supabase:",
            erro
        );


        /*
         * Fallback para o armazenamento local.
         */
        try {

            const dados =
                localStorage.getItem(
                    STORAGE_MEMBERS
                );


            if (dados) {

                const parsed =
                    JSON.parse(
                        dados
                    );


                membros =
                    Array.isArray(
                        parsed
                    )
                        ? parsed
                        : [];

            } else {

                membros = [];

            }

        } catch (
            erroLocal
        ) {

            console.error(
                "Erro ao carregar dados locais:",
                erroLocal
            );

            membros = [];

        }

    }

}


/* ============================================================
   SALVAR DADOS
   ============================================================ */

async function salvarDados() {

    try {

        const client =
            await inicializarSupabase();


        if (!client) {

            throw new Error(
                "Supabase indisponível."
            );

        }


        const registros =
            membros.map(
                membroParaBanco
            );


        if (
            registros.length > 0
        ) {

            const resultado =
                await client
                    .from(
                        SUPABASE_MEMBERS_TABLE
                    )
                    .upsert(
                        registros,
                        {
                            onConflict:
                                "id"
                        }
                    );


            if (
                resultado.error
            ) {

                throw resultado.error;

            }

        }


        /*
         * Mantém uma cópia local somente
         * como fallback.
         */
        localStorage.setItem(
            STORAGE_MEMBERS,
            JSON.stringify(
                membros
            )
        );


        return true;

    } catch (erro) {

        console.error(
            "Erro ao salvar dados no Supabase:",
            erro
        );


        try {

            localStorage.setItem(
                STORAGE_MEMBERS,
                JSON.stringify(
                    membros
                )
            );

        } catch (
            erroLocal
        ) {

            console.error(
                "Erro ao salvar fallback local:",
                erroLocal
            );

        }


        mostrarToast(
            "Não foi possível sincronizar com o banco online.",
            "error"
        );


        return false;

    }

}


/* ============================================================
   ATUALIZAÇÃO AUTOMÁTICA DO BANCO
   ============================================================ */

let sincronizacaoEmAndamento =
    false;


async function sincronizarMembrosOnline() {

    if (
        sincronizacaoEmAndamento ||
        document.hidden
    ) {

        return;

    }


    sincronizacaoEmAndamento =
        true;


    try {

        const client =
            await inicializarSupabase();


        if (!client) {
            return;
        }


        const membrosOnline =
            await carregarMembrosDoSupabase();


        let mudou =
            membros.length !==
            membrosOnline.length;


        if (!mudou) {

            for (
                const online
                of membrosOnline
            ) {

                const local =
                    membros.find(
                        item =>
                            String(
                                item.id
                            ) ===
                            String(
                                online.id
                            )
                    );


                if (
                    !local ||
                    JSON.stringify(
                        local
                    ) !==
                    JSON.stringify(
                        online
                    )
                ) {

                    mudou = true;
                    break;

                }

            }

        }


        if (mudou) {

            membros =
                membrosOnline;


            localStorage.setItem(
                STORAGE_MEMBERS,
                JSON.stringify(
                    membros
                )
            );


            atualizarTudo();

        }

    } catch (erro) {

        console.warn(
            "Sincronização online não concluída:",
            erro
        );

    } finally {

        sincronizacaoEmAndamento =
            false;

    }

}


/*
 * Consulta o banco a cada 5 segundos.
 * Assim outros computadores conseguem
 * enxergar as alterações.
 */

setInterval(
    sincronizarMembrosOnline,
    5000
);


/* ============================================================
   CONTA
   ============================================================ */

function obterContaCriada() {

    try {

        const dados =
            localStorage.getItem(
                STORAGE_ACCOUNT
            );


        if (!dados) {
            return null;
        }


        return JSON.parse(
            dados
        );

    } catch (erro) {

        console.error(
            "Erro ao carregar conta:",
            erro
        );


        return null;

    }

}


function salvarConta(
    usuario,
    senha
) {

    try {

        localStorage.setItem(
            STORAGE_ACCOUNT,
            JSON.stringify({

                usuario:
                    usuario,

                senha:
                    senha,

                criadoEm:
                    new Date()
                        .toISOString()

            })
        );


        return true;

    } catch (erro) {

        console.error(
            "Erro ao salvar conta:",
            erro
        );


        return false;

    }

}


/* ============================================================
   LOGIN
   ============================================================ */

function configurarLogin() {

    const form =
        document.getElementById(
            "loginForm"
        );


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",
        processarLogin
    );

}


function processarLogin(
    event
) {

    event.preventDefault();


    const usuario =
        document
            .getElementById(
                "username"
            )
            ?.value
            .trim() ||
        "";


    const senha =
        document
            .getElementById(
                "password"
            )
            ?.value ||
        "";


    const error =
        document.getElementById(
            "loginError"
        );


    const success =
        document.getElementById(
            "loginSuccessMessage"
        );


    if (
        usuario.length <
            MIN_LOGIN_LENGTH ||
        senha.length <
            MIN_LOGIN_LENGTH
    ) {

        if (error) {

            error.hidden =
                false;


            const mensagem =
                error.querySelector(
                    "span"
                );


            if (mensagem) {

                mensagem.textContent =
                    "Usuário ou senha incorretos.";

            }

        }


        if (success) {
            success.hidden =
                true;
        }


        return;

    }


    if (error) {
        error.hidden =
            true;
    }


    if (success) {
        success.hidden =
            false;
    }


    try {

        sessionStorage.setItem(
            "sgb_bfe_current_user",
            usuario
        );

    } catch (erro) {

        console.warn(
            "Não foi possível guardar o usuário da sessão.",
            erro
        );

    }


    localStorage.setItem(
        STORAGE_LOGIN,
        "true"
    );


    setTimeout(
        () => {

            if (success) {

                success.hidden =
                    true;

            }


            mostrarSistema();

        },
        350
    );

}


/*
 * Compatibilidade com o index.html.
 */

window.entrarNoSistema =
    function () {

        const usuario =
            document
                .getElementById(
                    "username"
                )
                ?.value
                .trim() ||
            "";


        const senha =
            document
                .getElementById(
                    "password"
                )
                ?.value ||
            "";


        if (
            usuario.length <
                MIN_LOGIN_LENGTH ||
            senha.length <
                MIN_LOGIN_LENGTH
        ) {

            const error =
                document.getElementById(
                    "loginError"
                );


            if (error) {
                error.hidden =
                    false;
            }


            return;

        }


        localStorage.setItem(
            STORAGE_LOGIN,
            "true"
        );


        try {

            sessionStorage.setItem(
                "sgb_bfe_current_user",
                usuario
            );

        } catch (erro) {

            console.warn(
                erro
            );

        }


        mostrarSistema();

    };


/* ============================================================
   CADASTRO DE CONTA
   ============================================================ */

function configurarCadastro() {

    const form =
        document.getElementById(
            "registerForm"
        );


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",
        event => {

            event.preventDefault();


            const usuario =
                document
                    .getElementById(
                        "regUsername"
                    )
                    ?.value
                    .trim() ||
                "";


            const senha =
                document
                    .getElementById(
                        "regPassword"
                    )
                    ?.value ||
                "";


            criarConta(
                usuario,
                senha
            );

        }
    );

}


window.criarConta =
    function (
        usuario,
        senha
    ) {

        usuario =
            String(
                usuario ||
                ""
            ).trim();


        senha =
            String(
                senha ||
                ""
            );


        const error =
            document.getElementById(
                "registerErrorMsg"
            );


        const success =
            document.getElementById(
                "registerSuccessMsg"
            );


        if (
            usuario.length <
                MIN_LOGIN_LENGTH ||
            senha.length <
                MIN_LOGIN_LENGTH
        ) {

            if (error) {

                error.hidden =
                    false;


                const mensagem =
                    error.querySelector(
                        "span"
                    );


                if (mensagem) {

                    mensagem.textContent =
                        "Usuário e senha precisam ter pelo menos 4 caracteres.";

                }

            }


            if (success) {
                success.hidden =
                    true;
            }


            return;

        }


        const salvo =
            salvarConta(
                usuario,
                senha
            );


        if (!salvo) {

            if (error) {

                error.hidden =
                    false;


                const mensagem =
                    error.querySelector(
                        "span"
                    );


                if (mensagem) {

                    mensagem.textContent =
                        "Não foi possível criar a conta.";

                }

            }


            return;

        }


        if (error) {
            error.hidden =
                true;
        }


        if (success) {
            success.hidden =
                false;
        }


        setTimeout(
            () => {

                const regUsuario =
                    document.getElementById(
                        "regUsername"
                    );


                const regSenha =
                    document.getElementById(
                        "regPassword"
                    );


                if (regUsuario) {
                    regUsuario.value =
                        "";
                }


                if (regSenha) {
                    regSenha.value =
                        "";
                }


                if (success) {
                    success.hidden =
                        true;
                }


                if (
                    typeof switchAuthTab ===
                    "function"
                ) {

                    switchAuthTab(
                        "login"
                    );

                }


                const loginUsuario =
                    document.getElementById(
                        "username"
                    );


                const loginSenha =
                    document.getElementById(
                        "password"
                    );


                if (loginUsuario) {

                    loginUsuario.value =
                        usuario;

                }


                if (loginSenha) {

                    loginSenha.value =
                        "";

                }


                if (loginSenha) {

                    loginSenha.focus();

                }

            },
            900
        );

    };


/* ============================================================
   VERIFICAÇÃO DO LOGIN
   ============================================================ */

function verificarLogin() {

    const logado =
        localStorage.getItem(
            STORAGE_LOGIN
        );


    if (
        logado === "true"
    ) {

        mostrarSistema();

    } else {

        mostrarLogin();

    }

}


/* ============================================================
   MOSTRAR SISTEMA
   ============================================================ */

function mostrarSistema() {

    const login =
        document.getElementById(
            "loginScreen"
        );


    const app =
        document.getElementById(
            "app"
        );


    if (login) {
        login.hidden =
            true;
    }


    if (app) {
        app.hidden =
            false;
    }


    atualizarDashboard();
    atualizarMembros();
    atualizarInatividade();
    atualizarCotas();

}


/* ============================================================
   MOSTRAR LOGIN
   ============================================================ */

function mostrarLogin() {

    const login =
        document.getElementById(
            "loginScreen"
        );


    const app =
        document.getElementById(
            "app"
        );


    if (login) {
        login.hidden =
            false;
    }


    if (app) {
        app.hidden =
            true;
    }

}


/* ============================================================
   SENHA
   ============================================================ */

function configurarSenha() {

    const button =
        document.getElementById(
            "togglePassword"
        );


    const input =
        document.getElementById(
            "password"
        );


    if (!button || !input) {
        return;
    }


    button.addEventListener(
        "click",
        () => {

            if (
                input.type ===
                "password"
            ) {

                input.type =
                    "text";


                button.setAttribute(
                    "aria-label",
                    "Ocultar senha"
                );


                button.innerHTML =
                    '<i class="fa-solid fa-eye-slash"></i>';

            } else {

                input.type =
                    "password";


                button.setAttribute(
                    "aria-label",
                    "Mostrar senha"
                );


                button.innerHTML =
                    '<i class="fa-solid fa-eye"></i>';

            }

        }
    );

}


/* ============================================================
   LOGOUT
   ============================================================ */

function configurarLogout() {

    const button =
        document.getElementById(
            "logoutButton"
        );


    if (!button) {
        return;
    }


    button.addEventListener(
        "click",
        () => {

            localStorage.removeItem(
                STORAGE_LOGIN
            );


            try {

                sessionStorage.removeItem(
                    "sgb_bfe_current_user"
                );

            } catch (erro) {

                console.warn(
                    erro
                );

            }


            fecharTodosModais();

            mostrarLogin();


            const usuario =
                document.getElementById(
                    "username"
                );


            const senha =
                document.getElementById(
                    "password"
                );


            if (usuario) {
                usuario.value =
                    "";
            }


            if (senha) {
                senha.value =
                    "";
            }


            const error =
                document.getElementById(
                    "loginError"
                );


            if (error) {
                error.hidden =
                    true;
            }

        }
    );

}


/* ============================================================
   DATA
   ============================================================ */

function configurarData() {

    atualizarData();


    setInterval(
        atualizarData,
        60000
    );

}


function atualizarData() {

    const elemento =
        document.getElementById(
            "currentDate"
        );


    if (!elemento) {
        return;
    }


    const agora =
        new Date();


    elemento.textContent =
        agora.toLocaleDateString(
            "pt-BR",
            {
                day:
                    "2-digit",

                month:
                    "2-digit",

                year:
                    "numeric"
            }
        );

}


/* ============================================================
   SIDEBAR
   ============================================================ */

function configurarSidebar() {

    const toggle =
        document.getElementById(
            "sidebarToggle"
        );


    const sidebar =
        document.getElementById(
            "sidebar"
        );


    if (!toggle || !sidebar) {
        return;
    }


    const estadoSalvo =
        localStorage.getItem(
            STORAGE_SIDEBAR
        );


    if (
        estadoSalvo ===
        "closed"
    ) {

        sidebar.classList.add(
            "collapsed"
        );

    }


toggle.addEventListener("click", () => {

    if (window.innerWidth <= 900) {
        sidebar.classList.toggle("sidebar-open");
        return;
    }

    sidebar.classList.toggle("collapsed");

    localStorage.setItem(
        STORAGE_SIDEBAR,
        sidebar.classList.contains("collapsed")
            ? "closed"
            : "open"
    );

});


/* ============================================================
   NAVEGAÇÃO
   ============================================================ */

function configurarNavegacao() {

    const botoes =
        document.querySelectorAll(
            ".nav-item[data-page]"
        );


    botoes.forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    const page =
                        button.dataset.page;


                    if (!page) {
                        return;
                    }


                    navegarPara(
                        page
                    );

                }
            );

        }
    );


    const categorias =
        document.querySelectorAll(
            ".category-item[data-category]"
        );


    categorias.forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    const categoria =
                        button.dataset.category;


                    if (!categoria) {
                        return;
                    }


                    abrirCategoria(
                        categoria
                    );

                }
            );

        }
    );


    const verInativos =
        document.getElementById(
            "viewInactiveButton"
        );


    if (verInativos) {

        verInativos.addEventListener(
            "click",
            () => {

                navegarPara(
                    "inatividade"
                );

            }
        );

    }

}


function navegarPara(
    page
) {

    document
        .querySelectorAll(
            ".page"
        )
        .forEach(
            section => {

                section.classList.remove(
                    "active-page"
                );

            }
        );


    const pagina =
        document.getElementById(
            `page-${page}`
        );


    if (pagina) {

        pagina.classList.add(
            "active-page"
        );

    }


    document
        .querySelectorAll(
            ".nav-item[data-page]"
        )
        .forEach(
            button => {

                button.classList.toggle(
                    "active",
                    button.dataset.page ===
                    page
                );

            }
        );


    document
        .querySelectorAll(
            ".category-item"
        )
        .forEach(
            button => {

                button.classList.remove(
                    "active"
                );

            }
        );


    atualizarCabecalho(
        page
    );

}


/* ============================================================
   CABEÇALHO
   ============================================================ */

function atualizarCabecalho(
    page
) {

    const title =
        document.getElementById(
            "pageTitle"
        );


    const breadcrumb =
        document.getElementById(
            "breadcrumb"
        );


    const nomes = {

        dashboard: [
            "VISÃO GERAL",
            "Dashboard"
        ],

        membros: [
            "GERENCIAMENTO",
            "Membros"
        ],

        inatividade: [
            "MONITORAMENTO",
            "Inatividade"
        ],

        cotas: [
            "DESEMPENHO SEMANAL",
            "Cotas"
        ],

        categoria: [
            "CATEGORIA",
            categoriaAtual ||
            "Categoria"
        ]

    };


    const dados =
        nomes[page] ||
        nomes.dashboard;


    if (breadcrumb) {

        breadcrumb.textContent =
            dados[0];

    }


    if (title) {

        title.textContent =
            dados[1];

    }

}


/* ============================================================
   CATEGORIAS
   ============================================================ */

function abrirCategoria(
    categoria
) {

    categoriaAtual =
        categoria;


    document
        .querySelectorAll(
            ".nav-item[data-page]"
        )
        .forEach(
            button => {

                button.classList.remove(
                    "active"
                );

            }
        );


    document
        .querySelectorAll(
            ".category-item"
        )
        .forEach(
            button => {

                button.classList.toggle(
                    "active",
                    button.dataset.category ===
                    categoria
                );

            }
        );


    const pagina =
        document.getElementById(
            "page-categoria"
        );


    if (!pagina) {
        return;
    }


    document
        .querySelectorAll(
            ".page"
        )
        .forEach(
            section => {

                section.classList.remove(
                    "active-page"
                );

            }
        );


    pagina.classList.add(
        "active-page"
    );


    const titulo =
        document.getElementById(
            "categoryPageTitle"
        );


    const label =
        document.getElementById(
            "categoryPageLabel"
        );


    const descricao =
        document.getElementById(
            "categoryPageDescription"
        );


    const config =
        CATEGORIAS[categoria];


    if (titulo) {

        titulo.textContent =
            categoria;

    }


    if (label) {

        label.textContent =
            `${categoria.toUpperCase()} • [${config?.sigla || ""}]`;

    }


    if (descricao) {

        descricao.textContent =
            config?.descricao ||
            `Membros da categoria ${categoria}.`;

    }


    atualizarCabecalho(
        "categoria"
    );


    renderizarCategoria(
        categoria
    );

}


function renderizarCategoria(
    categoria
) {

    const container =
        document.getElementById(
            "categoryMembersContainer"
        );


    if (!container) {
        return;
    }


    const lista =
        membros.filter(
            membro =>
                membro.rank ===
                categoria
        );


    if (
        lista.length ===
        0
    ) {

        container.innerHTML =
            criarEstadoVazio(
                "fa-users",
                "Nenhum membro nesta categoria",
                "Cadastre um membro para visualizar os dados aqui."
            );


        return;

    }


    container.innerHTML =
        lista
            .map(
                criarCardMembro
            )
            .join("");


    adicionarEventosCards(
        container
    );

}


/* ============================================================
   MEMBROS
   ============================================================ */

function configurarMembros() {

    const addButton =
        document.getElementById(
            "addMemberButton"
        );


    if (addButton) {

        addButton.addEventListener(
            "click",
            abrirModalNovoMembro
        );

    }


    const form =
        document.getElementById(
            "memberForm"
        );


    if (form) {

        form.addEventListener(
            "submit",
            salvarMembroFormulario
        );

    }


    const cancel =
        document.getElementById(
            "cancelMemberButton"
        );


    if (cancel) {

        cancel.addEventListener(
            "click",
            fecharModalMembro
        );

    }


    const clear =
        document.getElementById(
            "clearSearch"
        );


    if (clear) {

        clear.addEventListener(
            "click",
            () => {

                const search =
                    document.getElementById(
                        "memberSearch"
                    );


                if (search) {
                    search.value =
                        "";
                }


                atualizarMembros();

            }
        );

    }

}


/* ============================================================
   NOVO MEMBRO
   ============================================================ */

function abrirModalNovoMembro() {

    membroEditandoId =
        null;


    const form =
        document.getElementById(
            "memberForm"
        );


    if (form) {
        form.reset();
    }


    const id =
        document.getElementById(
            "memberId"
        );


    if (id) {
        id.value =
            "";
    }


    const dias =
        document.getElementById(
            "inactiveDays"
        );


    if (dias) {
        dias.value =
            "0";
    }


    const aval =
        document.getElementById(
            "hasAval"
        );


    if (aval) {
        aval.value =
            "nao";
    }


    const warning =
        document.getElementById(
            "hasWarning"
        );


    if (warning) {
        warning.value =
            "nao";
    }


    const completed =
        document.getElementById(
            "quotaCompletedInput"
        );


    if (completed) {
        completed.value =
            "0";
    }


    const status =
        document.getElementById(
            "quotaStatus"
        );


    if (status) {
        status.value =
            "pendente";
    }


    const unit =
        document.getElementById(
            "quotaUnit"
        );


    if (unit) {
        unit.value =
            "horas";
    }


    const titulo =
        document.getElementById(
            "memberModalTitle"
        );


    if (titulo) {

        titulo.textContent =
            "Novo membro";

    }


    atualizarMetaFormulario();


    const modal =
        document.getElementById(
            "memberModal"
        );


    if (modal) {
        modal.hidden =
            false;
    }

}


/* ============================================================
   EDITAR MEMBRO
   ============================================================ */

function abrirModalEditar(
    id
) {

    const membro =
        membros.find(
            item =>
                String(item.id) ===
                String(id)
        );


    if (!membro) {
        return;
    }


    membroEditandoId =
        membro.id;


    preencherFormulario(
        membro
    );


    const titulo =
        document.getElementById(
            "memberModalTitle"
        );


    if (titulo) {

        titulo.textContent =
            "Editar membro";

    }


    const modal =
        document.getElementById(
            "memberModal"
        );


    if (modal) {
        modal.hidden =
            false;
    }

}


/* ============================================================
   PREENCHER FORMULÁRIO
   ============================================================ */

function preencherFormulario(
    membro
) {

    definirValor(
        "memberId",
        membro.id
    );


    definirValor(
        "memberRoblox",
        membro.roblox
    );


    definirValor(
        "memberDiscord",
        membro.discord
    );


    definirValor(
        "memberRank",
        membro.rank
    );


    definirValor(
        "lastEvent",
        membro.lastEvent
    );


    definirValor(
        "lastEventDate",
        membro.lastEventDate
    );


    definirValor(
        "eventType",
        membro.eventType
    );


    definirValor(
        "inactiveDays",
        membro.inactiveDays ??
        0
    );


    definirValor(
        "hasAval",
        membro.hasAval ||
        "nao"
    );


    definirValor(
        "avalTime",
        membro.avalTime
    );


    definirValor(
        "hasWarning",
        membro.hasWarning ||
        "nao"
    );


    definirValor(
        "quotaCompletedInput",
        membro.quotaCompleted ??
        0
    );


    definirValor(
        "quotaUnit",
        membro.quotaUnit ||
        "horas"
    );


    definirValor(
        "quotaStatus",
        membro.quotaStatus ||
        "pendente"
    );


    atualizarMetaFormulario();

}


/* ============================================================
   UTILITÁRIOS DE FORMULÁRIO
   ============================================================ */

function definirValor(
    id,
    valor
) {

    const elemento =
        document.getElementById(
            id
        );


    if (!elemento) {
        return;
    }


    elemento.value =
        valor === null ||
        valor === undefined
            ? ""
            : valor;

}


function pegarValor(
    id
) {

    const elemento =
        document.getElementById(
            id
        );


    if (!elemento) {
        return "";
    }


    return elemento.value.trim();

}


/* ============================================================
   SALVAR MEMBRO
   ============================================================ */

async function salvarMembroFormulario(
    event
) {

    event.preventDefault();


    const roblox =
        pegarValor(
            "memberRoblox"
        );


    const discord =
        pegarValor(
            "memberDiscord"
        );


    const categoria =
        pegarValor(
            "memberRank"
        );


    if (!roblox) {

        mostrarToast(
            "Informe o nick do Roblox do membro.",
            "error"
        );


        const campo =
            document.getElementById(
                "memberRoblox"
            );


        if (campo) {
            campo.focus();
        }


        return;

    }


    if (!categoria) {

        mostrarToast(
            "Selecione a categoria do membro.",
            "error"
        );


        const campo =
            document.getElementById(
                "memberRank"
            );


        if (campo) {
            campo.focus();
        }


        return;

    }


    let quotaCompleted =
        Number(
            document.getElementById(
                "quotaCompletedInput"
            )?.value ||
            0
        );


    if (
        Number.isNaN(
            quotaCompleted
        )
    ) {

        quotaCompleted =
            0;

    }


    let inactiveDays =
        Number(
            document.getElementById(
                "inactiveDays"
            )?.value ||
            0
        );


    if (
        Number.isNaN(
            inactiveDays
        )
    ) {

        inactiveDays =
            0;

    }


    if (
        inactiveDays < 0
    ) {

        inactiveDays =
            0;

    }


    const dados = {

        roblox:
            roblox,

        discord:
            discord,

        rank:
            categoria,

        lastEvent:
            pegarValor(
                "lastEvent"
            ),

        lastEventDate:
            pegarValor(
                "lastEventDate"
            ),

        eventType:
            pegarValor(
                "eventType"
            ),

        inactiveDays:
            inactiveDays,

        hasAval:
            pegarValor(
                "hasAval"
            ) ||
            "nao",

        avalTime:
            pegarValor(
                "avalTime"
            ),

        hasWarning:
            pegarValor(
                "hasWarning"
            ) ||
            "nao",

        quotaCompleted:
            quotaCompleted,

        quotaUnit:
            pegarValor(
                "quotaUnit"
            ) ||
            "horas",

        quotaStatus:
            pegarValor(
                "quotaStatus"
            ) ||
            "pendente",

        atualizadoEm:
            new Date()
                .toISOString()

    };


    const idFormulario =
        pegarValor(
            "memberId"
        );


    if (
        membroEditandoId
    ) {

        const indice =
            membros.findIndex(
                membro =>
                    String(
                        membro.id
                    ) ===
                    String(
                        membroEditandoId
                    )
            );


        if (
            indice !==
            -1
        ) {

            membros[indice] = {

                ...membros[indice],

                ...dados

            };

        }

    } else {

        membros.push({

            id:
                gerarId(),

            criadoEm:
                new Date()
                    .toISOString(),

            ...dados

        });

    }


    const salvoOnline =
        await salvarDados();


    if (!salvoOnline) {
        return;
    }


    fecharModalMembro();

    atualizarTudo();


    mostrarToast(

        membroEditandoId

            ? "Membro atualizado com sucesso."

            : "Membro salvo com sucesso.",

        "success"

    );


    membroEditandoId =
        null;

}


/* ============================================================
   ID
   ============================================================ */

function gerarId() {

    return (

        Date.now()
            .toString(36) +

        Math.random()
            .toString(36)
            .substring(
                2,
                9
            )

    );

}


/* ============================================================
   MODAIS
   ============================================================ */

function configurarModal() {

    const close =
        document.getElementById(
            "closeMemberModal"
        );


    if (close) {

        close.addEventListener(
            "click",
            fecharModalMembro
        );

    }


    const closeView =
        document.getElementById(
            "closeMemberViewModal"
        );


    if (closeView) {

        closeView.addEventListener(
            "click",
            fecharModalVisualizacao
        );

    }


    const edit =
        document.getElementById(
            "editViewedMember"
        );


    if (edit) {

        edit.addEventListener(
            "click",
            editarMembroVisualizado
        );

    }


    const remove =
        document.getElementById(
            "deleteViewedMember"
        );


    if (remove) {

        remove.addEventListener(
            "click",
            excluirMembroVisualizado
        );

    }


    document
        .querySelectorAll(
            ".modal-overlay"
        )
        .forEach(
            modal => {

                modal.addEventListener(
                    "click",
                    event => {

                        if (
                            event.target ===
                            modal
                        ) {

                            modal.hidden =
                                true;

                        }

                    }
                );

            }
        );


    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key ===
                "Escape"
            ) {

                fecharTodosModais();

            }

        }
    );

}


function fecharModalMembro() {

    const modal =
        document.getElementById(
            "memberModal"
        );


    if (modal) {
        modal.hidden =
            true;
    }

}


function fecharModalVisualizacao() {

    const modal =
        document.getElementById(
            "memberViewModal"
        );


    if (modal) {
        modal.hidden =
            true;
    }


    membroVisualizadoId =
        null;

}


function fecharTodosModais() {

    document
        .querySelectorAll(
            ".modal-overlay"
        )
        .forEach(
            modal => {

                modal.hidden =
                    true;

            }
        );

}


/* ============================================================
   FILTROS
   ============================================================ */

function configurarFiltros() {

    const search =
        document.getElementById(
            "memberSearch"
        );


    const rank =
        document.getElementById(
            "rankFilter"
        );


    const status =
        document.getElementById(
            "statusFilter"
        );


    if (search) {

        search.addEventListener(
            "input",
            atualizarMembros
        );

    }


    if (rank) {

        rank.addEventListener(
            "change",
            atualizarMembros
        );

    }


    if (status) {

        status.addEventListener(
            "change",
            atualizarMembros
        );

    }

}


/* ============================================================
   OBTER MEMBROS FILTRADOS
   ============================================================ */

function obterMembrosFiltrados() {

    const pesquisa =
        document
            .getElementById(
                "memberSearch"
            )
            ?.value
            .trim()
            .toLowerCase() ||
        "";


    const categoria =
        document.getElementById(
            "rankFilter"
        )?.value ||
        "all";


    const status =
        document.getElementById(
            "statusFilter"
        )?.value ||
        "all";


    return membros.filter(
        membro => {

            const textoPesquisa = [

                membro.roblox,

                membro.discord,

                membro.lastEvent,

                membro.eventType,

                membro.rank

            ]

                .filter(Boolean)

                .join(" ")

                .toLowerCase();


            const correspondePesquisa =
                !pesquisa ||
                textoPesquisa.includes(
                    pesquisa
                );


            const correspondeCategoria =
                categoria ===
                    "all" ||
                membro.rank ===
                    categoria;


            const situacao =
                obterSituacaoMembro(
                    membro
                );


            const correspondeStatus =
                status ===
                    "all" ||
                situacao.filtro ===
                    status;


            return (

                correspondePesquisa &&

                correspondeCategoria &&

                correspondeStatus

            );

        }
    );

}


/* ============================================================
   RENDERIZAÇÃO DOS MEMBROS
   ============================================================ */

function atualizarMembros() {

    const container =
        document.getElementById(
            "membersContainer"
        );


    if (!container) {
        return;
    }


    const lista =
        obterMembrosFiltrados();


    const total =
        membros.length;


    const shown =
        document.getElementById(
            "membersShown"
        );


    const totalElement =
        document.getElementById(
            "membersTotal"
        );


    if (shown) {

        shown.textContent =
            lista.length;

    }


    if (totalElement) {

        totalElement.textContent =
            total;

    }


    if (
        lista.length ===
        0
    ) {

        container.innerHTML =
            criarEstadoVazio(
                "fa-users",

                total === 0
                    ? "Nenhum membro cadastrado"
                    : "Nenhum resultado encontrado",

                total === 0
                    ? "Clique em “Novo membro” para cadastrar o primeiro membro."
                    : "Tente alterar a pesquisa ou os filtros."
            );


        return;

    }


    let html =
        "";


    ORDEM_CATEGORIAS.forEach(
        categoria => {

            const categoriaMembros =
                lista.filter(
                    membro =>
                        membro.rank ===
                        categoria
                );


            if (
                categoriaMembros.length ===
                0
            ) {

                return;

            }


            html += `

                <div class="members-category">

                    <div class="members-category-header">

                        <div>

                            <span class="card-label">

                                CATEGORIA

                            </span>

                            <h3>

                                ${escapeHTML(
                                    categoria
                                )}

                            </h3>

                        </div>

                        <span class="count-badge">

                            ${categoriaMembros.length}

                            membro${
                                categoriaMembros.length ===
                                1
                                    ? ""
                                    : "s"
                            }

                        </span>

                    </div>


                    <div class="members-grid">

                        ${categoriaMembros

                            .map(
                                criarCardMembro
                            )

                            .join("")}

                    </div>

                </div>

            `;

        }
    );


    const semCategoria =
        lista.filter(
            membro =>
                !ORDEM_CATEGORIAS.includes(
                    membro.rank
                )
        );


    if (
        semCategoria.length >
        0
    ) {

        html += `

            <div class="members-category">

                <div class="members-category-header">

                    <div>

                        <span class="card-label">

                            OUTROS

                        </span>

                        <h3>

                            Sem categoria

                        </h3>

                    </div>

                    <span class="count-badge">

                        ${semCategoria.length}

                    </span>

                </div>

                <div class="members-grid">

                    ${semCategoria

                        .map(
                            criarCardMembro
                        )

                        .join("")}

                </div>

            </div>

        `;

    }


    container.innerHTML =
        html;


    adicionarEventosCards(
        container
    );

}


/* ============================================================
   CARD DO MEMBRO
   ============================================================ */

function criarCardMembro(
    membro
) {

    const situacao =
        obterSituacaoMembro(
            membro
        );


    const quota =
        calcularQuota(
            membro
        );


    const roblox =
        membro.roblox ||
        "Não informado";


    const discord =
        membro.discord ||
        "Não informado";


    const rank =
        membro.rank ||
        "Sem categoria";


    const evento =
        membro.lastEvent ||
        "Nenhum evento informado";


    const dias =
        Number(
            membro.inactiveDays
        ) ||
        0;


    return `

        <article
            class="member-card inactivity-${situacao.nivel}"
            data-member-id="${escapeHTML(
                membro.id
            )}"
        >

            <div class="member-card-top">

                <div class="member-avatar">

                    <i
                        class="fa-solid fa-user"
                    ></i>

                </div>


                <div class="member-main-info">

                    <strong>

                        ${escapeHTML(
                            roblox
                        )}

                    </strong>

                    <span>

                        ${escapeHTML(
                            rank
                        )}

                    </span>

                </div>


                <span
                    class="member-status status-${situacao.filtro}"
                >

                    ${situacao.texto}

                </span>

            </div>


            <div class="member-card-info">

                <div>

                    <span>
                        Discord
                    </span>

                    <strong>

                        ${escapeHTML(
                            discord
                        )}

                    </strong>

                </div>


                <div>

                    <span>
                        Último evento
                    </span>

                    <strong>

                        ${escapeHTML(
                            evento
                        )}

                    </strong>

                </div>


                <div>

                    <span>
                        Inatividade
                    </span>

                    <strong>

                        ${dias}

                        dia${
                            dias ===
                            1
                                ? ""
                                : "s"
                        }

                    </strong>

                </div>


                <div>

                    <span>
                        Cota
                    </span>

                    <strong>

                        ${Math.round(
                            quota.percentual
                        )}%

                    </strong>

                </div>

            </div>


            <div class="member-card-footer">

                <div class="member-tags">

                    ${
                        membro.hasAval ===
                        "sim"

                            ? `

                                <span class="member-tag">

                                    <i
                                        class="fa-solid fa-clock"
                                    ></i>

                                    Aval:

                                    ${escapeHTML(
                                        membro.avalTime ||
                                        "Ativo"
                                    )}

                                </span>

                              `

                            : ""
                    }


                    ${
                        membro.hasWarning ===
                        "sim"

                            ? `

                                <span
                                    class="member-tag warning"
                                >

                                    <i
                                        class="fa-solid fa-triangle-exclamation"
                                    ></i>

                                    Advertência

                                </span>

                              `

                            : ""
                    }

                </div>


                <div class="member-actions">

                    <button
                        type="button"
                        class="small-button view-member"
                        data-id="${escapeHTML(
                            membro.id
                        )}"
                    >

                        <i
                            class="fa-solid fa-eye"
                        ></i>

                        Ver

                    </button>


                    <button
                        type="button"
                        class="small-button edit-member"
                        data-id="${escapeHTML(
                            membro.id
                        )}"
                    >

                        <i
                            class="fa-solid fa-pen"
                        ></i>

                        Editar

                    </button>


                    <button
                        type="button"
                        class="small-button danger-button delete-member"
                        data-id="${escapeHTML(
                            membro.id
                        )}"
                    >

                        <i
                            class="fa-solid fa-trash"
                        ></i>

                    </button>

                </div>

            </div>

        </article>

    `;

}


/* ============================================================
   EVENTOS DOS CARDS
   ============================================================ */

function adicionarEventosCards(
    container
) {

    container
        .querySelectorAll(
            ".view-member"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () =>
                        abrirVisualizacao(
                            button.dataset.id
                        )
                );

            }
        );


    container
        .querySelectorAll(
            ".edit-member"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () =>
                        abrirModalEditar(
                            button.dataset.id
                        )
                );

            }
        );


    container
        .querySelectorAll(
            ".delete-member"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () =>
                        excluirMembro(
                            button.dataset.id
                        )
                );

            }
        );

}


/* ============================================================
   VISUALIZAÇÃO DO MEMBRO
   ============================================================ */

function abrirVisualizacao(
    id
) {

    const membro =
        membros.find(
            item =>
                String(
                    item.id
                ) ===
                String(
                    id
                )
        );


    if (!membro) {
        return;
    }


    membroVisualizadoId =
        membro.id;


    const titulo =
        document.getElementById(
            "viewMemberName"
        );


    if (titulo) {

        titulo.textContent =
            membro.roblox ||
            "Membro sem Roblox";

    }


    const content =
        document.getElementById(
            "memberViewContent"
        );


    if (!content) {
        return;
    }


    const situacao =
        obterSituacaoMembro(
            membro
        );


    const quota =
        calcularQuota(
            membro
        );


    content.innerHTML = `

        <div class="profile-overview">

            <div class="profile-avatar">

                <i
                    class="fa-solid fa-user-shield"
                ></i>

            </div>


            <div>

                <span class="card-label">

                    ${escapeHTML(
                        membro.rank ||
                        "SEM CATEGORIA"
                    )}

                </span>


                <h3>

                    ${escapeHTML(
                        membro.roblox ||
                        "Não informado"
                    )}

                </h3>


                <span
                    class="member-status status-${situacao.filtro}"
                >

                    ${situacao.texto}

                </span>

            </div>

        </div>


        <div class="profile-grid">

            ${campoPerfil(
                "Nick do Roblox",
                membro.roblox
            )}

            ${campoPerfil(
                "Discord",
                membro.discord
            )}

            ${campoPerfil(
                "Categoria",
                membro.rank
            )}

            ${campoPerfil(
                "Último evento",
                membro.lastEvent
            )}

            ${campoPerfil(
                "Data do evento",
                formatarData(
                    membro.lastEventDate
                )
            )}

            ${campoPerfil(
                "Tipo",
                membro.eventType
            )}

            ${campoPerfil(
                "Inatividade",
                `${
                    membro.inactiveDays ||
                    0
                } dia(s)`
            )}

            ${campoPerfil(
                "Aval",
                membro.hasAval ===
                "sim"
                    ? `Sim${
                        membro.avalTime
                            ? " — " +
                              membro.avalTime
                            : ""
                      }`
                    : "Não"
            )}

            ${campoPerfil(
                "Advertência",
                membro.hasWarning ===
                "sim"
                    ? "Sim"
                    : "Não"
            )}

            ${campoPerfil(
                "Meta",
                quota.metaTexto
            )}

            ${campoPerfil(
                "Realizado",
                quota.realizadoTexto
            )}

            ${campoPerfil(
                "Progresso",
                `${Math.round(
                    quota.percentual
                )}%`
            )}

            ${campoPerfil(
                "Situação da cota",
                quota.statusTexto
            )}

        </div>

    `;


    const modal =
        document.getElementById(
            "memberViewModal"
        );


    if (modal) {
        modal.hidden =
            false;
    }

}


/* ============================================================
   CAMPO DO PERFIL
   ============================================================ */

function campoPerfil(
    label,
    valor
) {

    return `

        <div class="profile-field">

            <span>

                ${escapeHTML(
                    label
                )}

            </span>

            <strong>

                ${escapeHTML(
                    valor === null ||
                    valor === undefined ||
                    valor === ""
                        ? "Não informado"
                        : String(
                            valor
                        )
                )}

            </strong>

        </div>

    `;

}


/* ============================================================
   EDITAR MEMBRO VISUALIZADO
   ============================================================ */

function editarMembroVisualizado() {

    if (
        !membroVisualizadoId
    ) {
        return;
    }


    const id =
        membroVisualizadoId;


    fecharModalVisualizacao();


    abrirModalEditar(
        id
    );

}


/* ============================================================
   EXCLUIR MEMBRO VISUALIZADO
   ============================================================ */

function excluirMembroVisualizado() {

    if (
        !membroVisualizadoId
    ) {
        return;
    }


    const id =
        membroVisualizadoId;


    fecharModalVisualizacao();


    excluirMembro(
        id
    );

}


/* ============================================================
   EXCLUIR MEMBRO
   ============================================================ */

async function excluirMembro(
    id
) {

    const indice =
        membros.findIndex(
            membro =>
                String(
                    membro.id
                ) ===
                String(
                    id
                )
        );


    if (
        indice ===
        -1
    ) {
        return;
    }


    const membroRemovido =
        membros[indice];


    const confirmar =
        window.confirm(
            `Deseja realmente excluir o membro "${membroRemovido.roblox || "sem nome"}"?`
        );


    if (!confirmar) {
        return;
    }


    membros.splice(
        indice,
        1
    );


    try {

        const client =
            await inicializarSupabase();


        if (!client) {

            throw new Error(
                "Supabase indisponível."
            );

        }


        const resultado =
            await client
                .from(
                    SUPABASE_MEMBERS_TABLE
                )
                .delete()
                .eq(
                    "id",
                    String(id)
                );


        if (
            resultado.error
        ) {

            throw resultado.error;

        }


        localStorage.setItem(
            STORAGE_MEMBERS,
            JSON.stringify(
                membros
            )
        );


        atualizarTudo();


        mostrarToast(
            "Membro excluído com sucesso.",
            "success"
        );

    } catch (erro) {

        console.error(
            "Erro ao excluir membro:",
            erro
        );


        membros.splice(
            indice,
            0,
            membroRemovido
        );


        try {

            localStorage.setItem(
                STORAGE_MEMBERS,
                JSON.stringify(
                    membros
                )
            );

        } catch (
            erroLocal
        ) {

            console.warn(
                erroLocal
            );

        }


        atualizarTudo();


        mostrarToast(
            "Não foi possível excluir o membro do banco online.",
            "error"
        );

    }

}


/* ============================================================
   FIM DA PARTE 1
   ============================================================ */
   function abrirVisualizacao(id) {

    const membro =
        membros.find(
            item => item.id === id
        );

    if (!membro) return;

    membroVisualizadoId = id;


    const titulo =
        document.getElementById(
            "viewMemberName"
        );

    if (titulo) {

        titulo.textContent =
            membro.roblox ||
            "Membro sem Roblox";

    }


    const content =
        document.getElementById(
            "memberViewContent"
        );

    if (!content) return;


    const situacao =
        obterSituacaoMembro(membro);


    const quota =
        calcularQuota(membro);


    content.innerHTML = `

        <div class="profile-overview">

            <div class="profile-avatar">
                <i class="fa-solid fa-user-shield"></i>
            </div>

            <div>

                <span class="card-label">
                    ${escapeHTML(
                        membro.rank || "SEM CATEGORIA"
                    )}
                </span>

                <h3>
                    ${escapeHTML(
                        membro.roblox ||
                        "Não informado"
                    )}
                </h3>

                <span
                    class="member-status status-${situacao.filtro}"
                >
                    ${situacao.texto}
                </span>

            </div>

        </div>


        <div class="profile-grid">

            ${campoPerfil(
                "Nick do Roblox",
                membro.roblox
            )}

            ${campoPerfil(
                "Discord",
                membro.discord
            )}

            ${campoPerfil(
                "Categoria",
                membro.rank
            )}

            ${campoPerfil(
                "Último evento",
                membro.lastEvent
            )}

            ${campoPerfil(
                "Data do evento",
                formatarData(membro.lastEventDate)
            )}

            ${campoPerfil(
                "Tipo",
                membro.eventType
            )}

            ${campoPerfil(
                "Inatividade",
                `${membro.inactiveDays || 0} dia(s)`
            )}

            ${campoPerfil(
                "Aval",
                membro.hasAval === "sim"
                    ? `Sim${membro.avalTime ? " — " + membro.avalTime : ""}`
                    : "Não"
            )}

            ${campoPerfil(
                "Advertência",
                membro.hasWarning === "sim"
                    ? "Sim"
                    : "Não"
            )}

            ${campoPerfil(
                "Meta",
                quota.metaTexto
            )}

            ${campoPerfil(
                "Realizado",
                quota.realizadoTexto
            )}

            ${campoPerfil(
                "Progresso",
                `${Math.round(quota.percentual)}%`
            )}

            ${campoPerfil(
                "Situação da cota",
                quota.statusTexto
            )}

        </div>

    `;


    const modal =
        document.getElementById(
            "memberViewModal"
        );

    if (modal) {
        modal.hidden = false;
    }

}


function campoPerfil(label, valor) {

    return `

        <div class="profile-field">

            <span>
                ${escapeHTML(label)}
            </span>

            <strong>
                ${escapeHTML(
                    valor === null ||
                    valor === undefined ||
                    valor === ""
                        ? "Não informado"
                        : String(valor)
                )}
            </strong>

        </div>

    `;

}


function editarMembroVisualizado() {

    if (!membroVisualizadoId) return;

    fecharModalVisualizacao();

    abrirModalEditar(
        membroVisualizadoId
    );

}


function excluirMembroVisualizado() {

    if (!membroVisualizadoId) return;

    const id =
        membroVisualizadoId;

    fecharModalVisualizacao();

    excluirMembro(id);

}


/* ============================================================
   EXCLUSÃO
   ============================================================ */

async function excluirMembro(id) {

    const membro =
        membros.find(
            item =>
                String(item.id) ===
                String(id)
        );

    if (!membro) return;


    const nome =
        membro.roblox ||
        "este membro";


    const confirmar =
        window.confirm(
            `Deseja realmente excluir ${nome}?

Esta ação removerá o cadastro deste membro.`
        );

    if (!confirmar) return;


    try {

        if (modoOnline) {

            sincronizando = true;

            const ok =
                await excluirMembroOnline(id);

            sincronizando = false;

            if (!ok) return;

        }


        membros =
            membros.filter(
                item =>
                    String(item.id) !==
                    String(id)
            );


        salvarDados();

        atualizarTudo();

        mostrarToast(
            "Membro excluído.",
            "success"
        );

    } catch (erro) {

        sincronizando = false;

        console.error(
            "Excluir membro:",
            erro
        );

        mostrarToast(
            erro.message ||
            "Não foi possível excluir o membro.",
            "error"
        );

    }

}


/* ============================================================
   INATIVIDADE
   ============================================================ */

function obterNivelInatividade(dias) {

    dias = Number(dias);


    if (
        Number.isNaN(dias) ||
        dias < 0
    ) {

        dias = 0;

    }


    if (dias <= 0) {

        return {

            nivel: 0,

            filtro: "active",

            texto:
                "Ativo — em dia"

        };

    }


    if (dias === 1) {

        return {

            nivel: 1,

            filtro: "warning",

            texto:
                "1 dia sem evento"

        };

    }


    if (dias === 2) {

        return {

            nivel: 2,

            filtro: "warning",

            texto:
                "2 dias sem evento"

        };

    }


    if (dias === 3) {

        return {

            nivel: 3,

            filtro: "warning",

            texto:
                "3 dias sem evento"

        };

    }


    if (dias === 4) {

        return {

            nivel: 4,

            filtro: "inactive",

            texto:
                "4 dias sem evento"

        };

    }


    if (dias === 5) {

        return {

            nivel: 5,

            filtro: "inactive",

            texto:
                "5 dias sem evento"

        };

    }


    if (
        dias >= 6 &&
        dias < 10
    ) {

        return {

            nivel: 6,

            filtro: "inactive",

            texto:
                `${dias} dias sem evento`

        };

    }


    return {

        nivel: 10,

        filtro: "inactive",

        texto:
            `${dias} dias sem evento`

    };

}


function obterSituacaoMembro(membro) {

    return obterNivelInatividade(
        membro.inactiveDays || 0
    );

}


/* ============================================================
   ATUALIZAR INATIVIDADE
   ============================================================ */

function atualizarInatividade() {

    const container =
        document.getElementById(
            "inactivityList"
        );


    const count =
        document.getElementById(
            "inactivityCount"
        );


    if (!container) return;


    const inativos =
        membros

            .filter(
                membro =>
                    Number(
                        membro.inactiveDays || 0
                    ) > 0
            )

            .sort(
                (a, b) =>
                    Number(
                        b.inactiveDays || 0
                    ) -
                    Number(
                        a.inactiveDays || 0
                    )
            );


    if (count) {

        count.textContent =
            `${inativos.length} membro${
                inativos.length === 1
                    ? ""
                    : "s"
            }`;

    }


    if (
        inativos.length === 0
    ) {

        container.innerHTML =
            criarEstadoVazio(
                "fa-user-check",
                "Nenhum membro inativo",
                "Não existem membros necessitando de acompanhamento."
            );

        return;

    }


    container.innerHTML =
        inativos
            .map(
                criarLinhaInatividade
            )
            .join("");


    container
        .querySelectorAll(
            ".view-member"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () =>
                        abrirVisualizacao(
                            button.dataset.id
                        )
                );

            }
        );

}


/* ============================================================
   LINHA DE INATIVIDADE
   ============================================================ */

function criarLinhaInatividade(
    membro
) {

    const situacao =
        obterSituacaoMembro(
            membro
        );


    const dias =
        Number(
            membro.inactiveDays || 0
        );


    return `

        <div
            class="inactivity-row inactivity-${situacao.nivel}"
        >

            <div class="inactivity-member">

                <div class="member-avatar">

                    <i
                        class="fa-solid fa-user"
                    ></i>

                </div>


                <div>

                    <strong>

                        ${escapeHTML(
                            membro.roblox ||
                            "Não informado"
                        )}

                    </strong>


                    <span>

                        ${escapeHTML(
                            membro.rank ||
                            "Sem categoria"
                        )}

                    </span>

                </div>

            </div>


            <div class="inactivity-days">

                <strong>
                    ${dias}
                </strong>


                <span>

                    dia${
                        dias === 1
                            ? ""
                            : "s"
                    }

                </span>

            </div>


            <div>

                <span
                    class="member-status status-${situacao.filtro}"
                >

                    ${situacao.texto}

                </span>

            </div>


            <button
                type="button"
                class="small-button view-member"
                data-id="${escapeHTML(
                    membro.id
                )}"
            >

                <i
                    class="fa-solid fa-eye"
                ></i>

                Ver

            </button>

        </div>

    `;

}


/* ============================================================
   COTAS
   ============================================================ */

function configurarAval() {

    const rank =
        document.getElementById(
            "memberRank"
        );


    if (rank) {

        rank.addEventListener(
            "change",
            atualizarMetaFormulario
        );

    }


    const completed =
        document.getElementById(
            "quotaCompletedInput"
        );


    if (completed) {

        completed.addEventListener(
            "input",
            atualizarStatusCotaAutomaticamente
        );

    }


    const unit =
        document.getElementById(
            "quotaUnit"
        );


    if (unit) {

        unit.addEventListener(
            "change",
            atualizarStatusCotaAutomaticamente
        );

    }

}


/* ============================================================
   META DA COTA
   ============================================================ */

function atualizarMetaFormulario() {

    const categoria =
        document
            .getElementById(
                "memberRank"
            )
            ?.value ||
        "";


    const target =
        document.getElementById(
            "quotaTarget"
        );


    const unit =
        document.getElementById(
            "quotaUnit"
        );


    if (!target) return;


    const config =
        CATEGORIAS[
            categoria
        ];


    if (!config) {

        target.value = "";

        return;

    }


    if (unit) {

        unit.value =
            config.unidade;

    }


    if (
        config.unidade ===
        "horas"
    ) {

        target.value =
            `${formatarNumero(
                config.meta
            )} horas`;

    } else {

        target.value =
            `${formatarNumero(
                config.meta
            )} TAFs`;

    }


    atualizarStatusCotaAutomaticamente();

}


/* ============================================================
   STATUS AUTOMÁTICO DA COTA
   ============================================================ */

function atualizarStatusCotaAutomaticamente() {

    const categoria =
        document
            .getElementById(
                "memberRank"
            )
            ?.value ||
        "";


    const realizado =
        Number(
            document
                .getElementById(
                    "quotaCompletedInput"
                )
                ?.value ||
            0
        );


    const status =
        document.getElementById(
            "quotaStatus"
        );


    const config =
        CATEGORIAS[
            categoria
        ];


    if (
        !status ||
        !config
    ) return;


    if (
        realizado <= 0
    ) {

        status.value =
            "pendente";

    } else if (
        realizado >=
        config.meta
    ) {

        status.value =
            "concluida";

    } else {

        status.value =
            "parcial";

    }

}


/* ============================================================
   CALCULAR COTA
   ============================================================ */

function calcularQuota(
    membro
) {

    const categoria =
        membro.rank;


    const config =
        CATEGORIAS[
            categoria
        ];


    if (!config) {

        return {

            percentual:
                0,

            meta:
                0,

            metaTexto:
                "Não definida",

            realizadoTexto:
                formatarNumero(
                    Number(
                        membro.quotaCompleted ||
                        0
                    )
                ),

            statusTexto:
                traduzirStatusCota(
                    membro.quotaStatus
                )

        };

    }


    const realizado =
        Number(
            membro.quotaCompleted ||
            0
        );


    const percentual =
        config.meta > 0
            ?
            Math.min(
                100,
                Math.max(
                    0,
                    (
                        realizado /
                        config.meta
                    ) * 100
                )
            )
            :
            0;


    const metaTexto =
        config.unidade ===
        "horas"
            ?
            `${formatarNumero(
                config.meta
            )} horas`
            :
            `${formatarNumero(
                config.meta
            )} TAFs`;


    const realizadoTexto =
        config.unidade ===
        "horas"
            ?
            `${formatarNumero(
                realizado
            )} horas`
            :
            `${formatarNumero(
                realizado
            )} TAFs`;


    let status =
        membro.quotaStatus;


    if (!status) {

        if (
            realizado >=
            config.meta
        ) {

            status =
                "concluida";

        } else if (
            realizado > 0
        ) {

            status =
                "parcial";

        } else {

            status =
                "pendente";

        }

    }


    return {

        percentual,

        meta:
            config.meta,

        metaTexto,

        realizadoTexto,

        statusTexto:
            traduzirStatusCota(
                status
            )

    };

}


/* ============================================================
   TRADUZIR STATUS
   ============================================================ */

function traduzirStatusCota(
    status
) {

    const nomes = {

        pendente:
            "Pendente",

        parcial:
            "Parcial",

        concluida:
            "Concluída"

    };


    return (
        nomes[
            status
        ] ||
        "Não informado"
    );

}


/* ============================================================
   ATUALIZAR COTAS
   ============================================================ */

function atualizarCotas() {

    atualizarCardsCotas();

    atualizarTabelaCotas();

}


/* ============================================================
   CARDS DE COTA
   ============================================================ */

function atualizarCardsCotas() {

    document
        .querySelectorAll(
            "[data-quota-progress]"
        )
        .forEach(
            barra => {

                const categoria =
                    barra
                        .dataset
                        .quotaProgress;


                const lista =
                    membros.filter(
                        membro =>
                            membro.rank ===
                            categoria
                    );


                if (
                    lista.length ===
                    0
                ) {

                    barra.style.width =
                        "0%";

                    return;

                }


                const totalPercentual =
                    lista.reduce(
                        (
                            soma,
                            membro
                        ) =>
                            soma +
                            calcularQuota(
                                membro
                            ).percentual,
                        0
                    );


                const media =
                    totalPercentual /
                    lista.length;


                barra.style.width =
                    `${Math.min(
                        100,
                        Math.max(
                            0,
                            media
                        )
                    )}%`;


                const percent =
                    document.querySelector(
                        `[data-quota-percent="${CSS.escape(
                            categoria
                        )}"]`
                    );


                if (percent) {

                    percent.textContent =
                        `${Math.round(
                            media
                        )}%`;

                }

            }
        );

}


/* ============================================================
   TABELA DE COTAS
   ============================================================ */

function atualizarTabelaCotas() {

    const tbody =
        document.getElementById(
            "quotaTableBody"
        );


    if (!tbody) return;


    if (
        membros.length ===
        0
    ) {

        tbody.innerHTML = `

            <tr class="table-empty">

                <td colspan="6">

                    ${criarEstadoVazio(
                        "fa-clipboard-list",
                        "Nenhum membro cadastrado",
                        "Os dados das cotas aparecerão aqui após o cadastro."
                    )}

                </td>

            </tr>

        `;

        return;

    }


    tbody.innerHTML =
        membros
            .map(
                membro => {

                    const quota =
                        calcularQuota(
                            membro
                        );


                    return `

                        <tr>

                            <td>

                                <strong>

                                    ${escapeHTML(
                                        membro.roblox ||
                                        "Não informado"
                                    )}

                                </strong>

                            </td>


                            <td>

                                ${escapeHTML(
                                    membro.rank ||
                                    "Sem categoria"
                                )}

                            </td>


                            <td>

                                ${escapeHTML(
                                    quota.metaTexto
                                )}

                            </td>


                            <td>

                                ${escapeHTML(
                                    quota.realizadoTexto
                                )}

                            </td>


                            <td>

                                <div
                                    class="table-progress"
                                >

                                    <div
                                        class="quota-progress"
                                    >

                                        <div
                                            class="quota-progress-bar"
                                            style="width:${quota.percentual}%"
                                        ></div>

                                    </div>


                                    <span>

                                        ${Math.round(
                                            quota.percentual
                                        )}%

                                    </span>

                                </div>

                            </td>


                            <td>

                                <span
                                    class="quota-status ${classeStatusCota(
                                        quota.statusTexto
                                    )}"
                                >

                                    ${escapeHTML(
                                        quota.statusTexto
                                    )}

                                </span>

                            </td>

                        </tr>

                    `;

                }
            )
            .join("");

}


/* ============================================================
   CLASSE DA COTA
   ============================================================ */

function classeStatusCota(
    status
) {

    if (
        status ===
        "Concluída"
    ) {

        return "completed";

    }


    if (
        status ===
        "Parcial"
    ) {

        return "partial";

    }


    return "pending";

}


/* ============================================================
   DASHBOARD
   ============================================================ */

function atualizarDashboard() {

    const total =
        membros.length;


    const ativos =
        membros.filter(
            membro =>
                Number(
                    membro.inactiveDays ||
                    0
                ) ===
                0
        ).length;


    const inativos =
        membros.filter(
            membro =>
                Number(
                    membro.inactiveDays ||
                    0
                ) > 0
        ).length;


    const atencao =
        membros.filter(
            membro => {

                const dias =
                    Number(
                        membro.inactiveDays ||
                        0
                    );


                return (
                    dias >= 1 &&
                    dias <= 3
                );

            }
        ).length;


    definirTexto(
        "totalMembers",
        total
    );


    definirTexto(
        "activeMembers",
        ativos
    );


    definirTexto(
        "inactiveMembers",
        inativos
    );


    let percentualCota =
        0;


    if (
        total > 0
    ) {

        percentualCota =
            membros.reduce(
                (
                    soma,
                    membro
                ) =>
                    soma +
                    calcularQuota(
                        membro
                    ).percentual,
                0
            ) /
            total;

    }


    definirTexto(
        "quotaCompleted",
        `${Math.round(
            percentualCota
        )}%`
    );


    definirTexto(
        "activePercentage",
        `${
            total > 0
                ?
                Math.round(
                    (
                        ativos /
                        total
                    ) * 100
                )
                :
                0
        }%`
    );


    definirTexto(
        "legendActive",
        ativos
    );


    definirTexto(
        "legendWarning",
        atencao
    );


    definirTexto(
        "legendInactive",
        inativos
    );


    atualizarDistribuicaoCategorias();

    atualizarAlertas();

}


/* ============================================================
   DISTRIBUIÇÃO POR CATEGORIA
   ============================================================ */

function atualizarDistribuicaoCategorias() {

    document
        .querySelectorAll(
            "[data-rank-count]"
        )
        .forEach(
            elemento => {

                const categoria =
                    elemento
                        .dataset
                        .rankCount;


                const quantidade =
                    membros.filter(
                        membro =>
                            membro.rank ===
                            categoria
                    ).length;


                elemento.textContent =
                    quantidade;

            }
        );

}


/* ============================================================
   ALERTAS
   ============================================================ */

function atualizarAlertas() {

    const container =
        document.getElementById(
            "dashboardAlerts"
        );


    if (!container) return;


    const alertas =
        membros

            .filter(
                membro =>
                    Number(
                        membro.inactiveDays ||
                        0
                    ) > 0
            )

            .sort(
                (a, b) =>
                    Number(
                        b.inactiveDays ||
                        0
                    ) -
                    Number(
                        a.inactiveDays ||
                        0
                    )
            )

            .slice(
                0,
                5
            );


    if (
        alertas.length ===
        0
    ) {

        container.innerHTML =
            criarEstadoVazio(
                "fa-circle-check",
                "Nenhum alerta no momento",
                "Os membros que necessitarem de acompanhamento aparecerão aqui."
            );

        return;

    }


    container.innerHTML =
        alertas
            .map(
                membro => {

                    const situacao =
                        obterSituacaoMembro(
                            membro
                        );


                    return `

                        <div
                            class="alert-row inactivity-${situacao.nivel}"
                        >

                            <div
                                class="member-avatar"
                            >

                                <i
                                    class="fa-solid fa-user"
                                ></i>

                            </div>


                            <div
                                class="alert-info"
                            >

                                <strong>

                                    ${escapeHTML(
                                        membro.roblox ||
                                        "Não informado"
                                    )}

                                </strong>


                                <span>

                                    ${escapeHTML(
                                        membro.rank ||
                                        "Sem categoria"
                                    )}

                                </span>

                            </div>


                            <span
                                class="member-status status-${situacao.filtro}"
                            >

                                ${situacao.texto}

                            </span>


                            <button
                                type="button"
                                class="small-button view-member"
                                data-id="${escapeHTML(
                                    membro.id
                                )}"
                            >

                                Ver

                            </button>

                        </div>

                    `;

                }
            )
            .join("");


    container
        .querySelectorAll(
            ".view-member"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () =>
                        abrirVisualizacao(
                            button.dataset.id
                        )
                );

            }
        );

}


/* ============================================================
   ATUALIZAÇÃO GERAL
   ============================================================ */

function atualizarTudo() {

    atualizarDashboard();

    atualizarMembros();

    atualizarInatividade();

    atualizarCotas();


    if (
        categoriaAtual
    ) {

        renderizarCategoria(
            categoriaAtual
        );

    }

}


/* ============================================================
   TOAST
   ============================================================ */

function mostrarToast(
    mensagem,
    tipo = "success"
) {

    const container =
        document.getElementById(
            "toastContainer"
        );


    if (!container) return;


    const toast =
        document.createElement(
            "div"
        );


    toast.className =
        `toast toast-${tipo}`;


    const icone =
        tipo === "error"
            ?
            "fa-circle-exclamation"
            :
            tipo === "warning"
                ?
                "fa-triangle-exclamation"
                :
                "fa-circle-check";


    toast.innerHTML = `

        <i
            class="fa-solid ${icone}"
        ></i>

        <span>

            ${escapeHTML(
                mensagem
            )}

        </span>

    `;


    container.appendChild(
        toast
    );


    setTimeout(
        () => {

            toast.classList.add(
                "toast-hide"
            );


            setTimeout(
                () => {

                    toast.remove();

                },
                300
            );

        },
        3000
    );

}


/* ============================================================
   ESTADO VAZIO
   ============================================================ */

function criarEstadoVazio(
    icone,
    titulo,
    descricao
) {

    return `

        <div class="empty-state">

            <div class="empty-icon">

                <i
                    class="fa-solid ${icone}"
                ></i>

            </div>


            <strong>

                ${escapeHTML(
                    titulo
                )}

            </strong>


            <span>

                ${escapeHTML(
                    descricao
                )}

            </span>

        </div>

    `;

}


/* ============================================================
   FUNÇÕES AUXILIARES
   ============================================================ */

function definirTexto(
    id,
    texto
) {

    const elemento =
        document.getElementById(
            id
        );


    if (elemento) {

        elemento.textContent =
            texto;

    }

}


function formatarNumero(
    numero
) {

    const valor =
        Number(
            numero
        );


    if (
        Number.isInteger(
            valor
        )
    ) {

        return String(
            valor
        );

    }


    return valor
        .toFixed(
            1
        )
        .replace(
            ".",
            ","
        );

}


function formatarData(
    data
) {

    if (!data) {

        return "";

    }


    const partes =
        data.split(
            "-"
        );


    if (
        partes.length !==
        3
    ) {

        return data;

    }


    return `${partes[2]}/${partes[1]}/${partes[0]}`;

}


function escapeHTML(
    valor
) {

    return String(
        valor ??
        ""
    )

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}


/* ============================================================
   EXPERIÊNCIA / MOBILE / ROLAGEM
   ============================================================ */

function configurarRolagem() {

    const top =
        document.getElementById(
            "scrollTopButton"
        );


    const bottom =
        document.getElementById(
            "scrollBottomButton"
        );


    if (top) {

        top.addEventListener(
            "click",
            () =>
                window.scrollTo(
                    {
                        top: 0,
                        behavior: "smooth"
                    }
                )
        );

    }


    if (bottom) {

        bottom.addEventListener(
            "click",
            () =>
                window.scrollTo(
                    {
                        top:
                            document
                                .documentElement
                                .scrollHeight,

                        behavior:
                            "smooth"
                    }
                )
        );

    }

}


function configurarResponsividade() {

    document
        .querySelectorAll(
            ".nav-item[data-page]"
        )
        .forEach(
            item => {

                item.addEventListener(
                    "click",
                    () => {

                        if (
                            window.innerWidth <=
                            900
                        ) {

                            document
                                .getElementById(
                                    "sidebar"
                                )
                                ?.classList
                                .remove(
                                    "mobile-open"
                                );

                        }

                    }
                );

            }
        );

            const menuButton =
        document.getElementById("menuButton") ||
        document.querySelector(".menu-button") ||
        document.querySelector(".mobile-menu-button");

    if (menuButton) {

        menuButton.addEventListener("click", () => {

            const sidebar =
                document.getElementById("sidebar") ||
                document.querySelector(".sidebar");

            if (sidebar) {

                sidebar.classList.toggle("sidebar-open");

            }

        });

    }

    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key ===
                "Escape"
            ) {

                fecharTodosModais();

            }

        }
    );

}


/* ============================================================
   COMPATIBILIDADE COM CAMPOS OPCIONAIS
   ============================================================ */

function pegarValorSeguro(
    id
) {

    return (
        document
            .getElementById(
                id
            )
            ?.value
            ?.trim?.() ||
        ""
    );

}


/* ============================================================
   GARANTIA CONTRA SUBMISSÃO NATIVA
   ============================================================ */

document.addEventListener(
    "invalid",
    event => {

        /*
         * Nenhum campo do cadastro deve impedir
         * o formulário de ser enviado.
         */

        const form =
            event.target.closest(
                "#memberForm"
            );


        if (form) {

            event.preventDefault();

        }

    },
    true
);


/* ============================================================
   SUPABASE • DADOS ONLINE
   ============================================================ */

function serializarObservacoes(
    membro
) {

    return JSON.stringify({

        eventType:
            membro.eventType ||
            "",

        inactiveDays:
            Number(
                membro.inactiveDays ||
                0
            ),

        hasAval:
            membro.hasAval ||
            "nao",

        avalTime:
            membro.avalTime ||
            "",

        hasWarning:
            membro.hasWarning ||
            "nao",

        quotaCompleted:
            Number(
                membro.quotaCompleted ||
                0
            ),

        quotaUnit:
            membro.quotaUnit ||
            "horas",

        quotaStatus:
            membro.quotaStatus ||
            "pendente",

        atualizadoEm:
            membro.atualizadoEm ||
            new Date().toISOString()

    });

}


function desserializarObservacoes(
    texto
) {

    if (!texto) return {};

    try {

        return typeof texto === "string"
            ? JSON.parse(texto)
            : (
                texto ||
                {}
            );

    } catch {

        return {};

    }

}


function membroParaSupabase(
    membro
) {

    const user =
        usuarioAtual();


    return {

        id:
            membro.id,

        nick_roblox:
            membro.roblox ||
            null,

        discord:
            membro.discord ||
            null,

        patente:
            membro.rank ||
            null,

        categoria:
            membro.rank ||
            null,

        "último_evento":
            membro.lastEvent ||
            null,

        "data_último_evento":
            membro.lastEventDate ||
            null,

        status:
            Number(
                membro.inactiveDays ||
                0
            ) > 0
                ?
                "inativo"
                :
                "ativo",

        "observações":
            serializarObservacoes(
                membro
            ),

        cadastrado_por:
            user?.id ||
            null,

        criado_em:
            membro.criadoEm ||
            new Date().toISOString()

    };

}


function membroDeSupabase(
    row
) {

    const extra =
        desserializarObservacoes(
            row["observações"]
        );


    return {

        id:
            String(
                row.id
            ),

        roblox:
            row.nick_roblox ||
            "",

        discord:
            row.discord ||
            "",

        rank:
            row.patente ||
            row.categoria ||
            "",

        lastEvent:
            row["último_evento"] ||
            "",

        lastEventDate:
            row["data_último_evento"] ||
            "",

        inactiveDays:
            Number(
                extra.inactiveDays ||
                0
            ),

        eventType:
            extra.eventType ||
            "",

        hasAval:
            extra.hasAval ||
            "nao",

        avalTime:
            extra.avalTime ||
            "",

        hasWarning:
            extra.hasWarning ||
            "nao",

        quotaCompleted:
            Number(
                extra.quotaCompleted ||
                0
            ),

        quotaUnit:
            extra.quotaUnit ||
            "horas",

        quotaStatus:
            extra.quotaStatus ||
            "pendente",

        atualizadoEm:
            extra.atualizadoEm ||
            row.criado_em,

        criadoEm:
            row.criado_em ||
            new Date().toISOString()

    };

}


async function carregarMembrosOnline() {

    if (
        !modoOnline ||
        !window.__sgbSupabase
    ) {

        return;

    }


    try {

        const {
            data,
            error
        } =
            await window
                .__sgbSupabase
                .from(
                    SUPABASE_TABLE_MEMBERS
                )
                .select(
                    "*"
                )
                .order(
                    "criado_em",
                    {
                        ascending:
                            false
                    }
                );


        if (error) {

            throw error;

        }


        membros =
            Array.isArray(
                data
            )
                ?
                data.map(
                    membroDeSupabase
                )
                :
                [];


        salvarDados();

        atualizarTudo();

    } catch (erro) {

        console.error(
            "Carregar membros online:",
            erro
        );

        mostrarToast(
            "Não foi possível carregar os membros do Supabase. Verifique a tabela e as políticas RLS.",
            "warning"
        );

    }

}


async function salvarMembroOnline(
    membro
) {

    if (
        !modoOnline ||
        !window.__sgbSupabase
    ) {

        return true;

    }


    const payload =
        membroParaSupabase(
            membro
        );


    const existe =
        Boolean(
            membroEditandoId
        );


    if (existe) {

        const {
            data,
            error
        } =
            await window
                .__sgbSupabase
                .from(
                    SUPABASE_TABLE_MEMBERS
                )
                .update(
                    payload
                )
                .eq(
                    "id",
                    membro.id
                )
                .select(
                    "*"
                )
                .single();


        if (error) {

            throw error;

        }


        if (data) {

            return data;

        }


        return membro;

    }


    /*
     * Para novo membro:
     * o Supabase gera o ID quando
     * a coluna estiver configurada
     * com UUID/default.
     */

    const {
        id,
        ...novoPayload
    } =
        payload;


    const {
        data,
        error
    } =
        await window
            .__sgbSupabase
            .from(
                SUPABASE_TABLE_MEMBERS
            )
            .insert(
                novoPayload
            )
            .select(
                "*"
            )
            .single();


    if (error) {

        throw error;

    }


    return data;

}


/* ============================================================
   REALTIME
   ============================================================ */

function iniciarSincronizacaoOnline() {

    if (
        !modoOnline ||
        !window.__sgbSupabase
    ) {

        return;

    }


    try {

        if (
            window.__sgbRealtimeChannel
        ) {

            window
                .__sgbRealtimeChannel
                .unsubscribe();

        }


        window.__sgbRealtimeChannel =
            window
                .__sgbSupabase
                .channel(
                    "sgb-membros-live"
                )


                .on(
                    "postgres_changes",
                    {
                        event:
                            "*",

                        schema:
                            "public",

                        table:
                            SUPABASE_TABLE_MEMBERS
                    },

                    payload => {

                        if (
                            sincronizando
                        ) {

                            return;

                        }


                        if (
                            payload.eventType ===
                            "DELETE"
                        ) {

                            membros =
                                membros.filter(
                                    membro =>
                                        String(
                                            membro.id
                                        ) !==
                                        String(
                                            payload.old.id
                                        )
                                );

                        } else {

                            const novo =
                                membroDeSupabase(
                                    payload.new
                                );


                            const indice =
                                membros.findIndex(
                                    membro =>
                                        String(
                                            membro.id
                                        ) ===
                                        String(
                                            novo.id
                                        )
                                );


                            if (
                                indice >= 0
                            ) {

                                membros[
                                    indice
                                ] =
                                    novo;

                            } else {

                                membros.unshift(
                                    novo
                                );

                            }

                        }


                        salvarDados();

                        atualizarTudo();

                    }

                )


                .subscribe(
                    status => {

                        if (
                            status ===
                            "SUBSCRIBED"
                        ) {

                            atualizarStatusSistema(
                                "Banco online • ao vivo"
                            );

                        }

                    }
                );

    } catch (erro) {

        console.warn(
            "Realtime indisponível:",
            erro
        );

    }

}


/* ============================================================
   ATUALIZAR STATUS DO SISTEMA
   ============================================================ */

function atualizarStatusSistema(
    texto
) {

    const elemento =
        document.getElementById(
            "systemStatusText"
        );


    if (elemento) {

        elemento.textContent =
            texto;

    }

}


/* ============================================================
   FUNÇÕES DISPONÍVEIS PARA O HTML
   ============================================================ */

window.navegarPara =
    navegarPara;


window.abrirCategoria =
    abrirCategoria;


window.abrirModalNovoMembro =
    abrirModalNovoMembro;


window.abrirModalEditar =
    abrirModalEditar;


window.abrirVisualizacao =
    abrirVisualizacao;


window.excluirMembro =
    excluirMembro;


window.mostrarToast =
    mostrarToast;


window.atualizarTudo =
    atualizarTudo;


window.ATIVIDADES =
    typeof ATIVIDADES !== "undefined"
        ? ATIVIDADES
        : [];


/* ============================================================
   FIM DO SCRIPT.JS
   ============================================================ */