import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Input from './components/Input';
import Button from './components/Button';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ModalContainer from './components/Modal';

// Lista de buscas locais (colocada no topo para evitar erros de referência)
const LOCAL_SEARCH_QUERIES = [
  // Tecnologia & Programação
  'tecnologia', 'desenvolvimento web', 'react ts', 'programação python',
  'inteligencia artificial', 'computação em nuvem', 'segurança da informação',
  'gadgets lançamentos', 'smartphones 2026', 'teclado mecanico',

  // Notícias & Informações Gerais
  'noticias hoje', 'clima hoje', 'previsão do tempo', 'cotação do dolar',
  'bolsa de valores', 'ultimas noticias brasil', 'mercado financeiro',
  'impostos 2026', 'eleições candidatos',

  // Entretenimento, Cinema & Música
  'jogos pc', 'cinema', 'musica pop', 'lançamentos da netflix',
  'melhores filmes 2026', 'series para maratonar', 'jogos ps5',
  'animes da temporada', 'fatos curiosos', 'livros mais vendidos',
  'shows perto de mim', 'podcasts brasileiros', 'kpop novidades',

  // Viagens & Lugares
  'viagens brasil', 'turismo em sp', 'praias do nordeste',
  'destinos internacionais', 'dicas de viagem', 'pousadas no interior',
  'passagens baratas', 'roterios de viagem', 'pontos turísticos rio',

  // Esportes & Vida Saudável
  'futebol ao vivo', 'tabela do brasileirão', 'campeonato brasileiro',
  'exercicios em casa', 'treino de musculação', 'alimentos saudaveis',
  'resultados do futebol', 'formula 1 calendario',
  'nba placar', 'corrida de rua iniciantes', 'yoga para flexibilidade',

  // Culinária & Gastronomia
  'receitas fáceis', 'bodo de cenoura simples', 'sobremesas rapidas',
  'jantar rapido e facil', 'receitas airfryer', 'pratos vegetarianos',
  'cafés especiais', 'pão caseiro receita', 'comida brasileira típica',

  // Casa, Trabalho & Estilo de Vida
  'decoração sala pequena', 'dicas de organização', 'carreiras em tecnologia',
  'trabalho remoto vagas', 'dicas de produtividade', 'plantas para apartamento',
  'cuidados com pets', 'jardinagem para iniciantes', 'economia domestica',
  'dicas de estudos', 'ingles para iniciantes', 'como fazer meditação',
  'minimalismo simples', 'limpeza ecologica casa',

  // Finanças & Investimentos
  'investir em renda fixa', 'tesouro direto', 'carteira de ações',
  'cripto hoje', 'conta digital sem tarifa', 'como sair das dívidas',

  // Moda & Beleza
  'tendencias de moda', 'maquiagem natural', 'cabelos cacheados cuidados',
  'skincare rotina simples', 'roupas sustentáveis',

  // Educação & Carreira
  'cursos gratuitos online', 'faculdade eaD', 'certificações de ti',
  'redação enem dicas', 'primeiro emprego dicas',

  // Saúde & Bem-estar
  'sono de qualidade', 'terapia online', 'ansiedade como lidar',
  'alimentação para emagrecer', 'postura no trabalho',

  // Sustentabilidade & Meio Ambiente
  'reciclagem em casa', 'energia solar residencial', 'consumo consciente',
  'compostagem caseira',

  // Automóveis & Mobilidade
  'carros eletricos 2026', 'tabela fipe consulta', 'dicas de direction',
  'moto manutenção basica', 'apps de mobilidade urbana'
];

function App() {
  const [numSearches, setNumSearches] = useState<string>('25');
  const [data, setData] = useState<string[]>([]);
  const [openedWindows, setOpenedWindows] = useState<Set<Window>>(
    new Set<Window>()
  );
  const [searchedQueries, setSearchedQueries] = useState<Set<string>>(
    new Set<string>()
  );
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const isSearchingRef = useRef<boolean>(false);

  useEffect(() => {
    setData(LOCAL_SEARCH_QUERIES);
  }, []);

  const simulateSearch = async () => {
    // Intervalo entre 5 e 10 segundos
    const delay = Math.floor(Math.random() * 5000) + 5000;
    return new Promise((resolve) => setTimeout(resolve, delay));
  };

  function getRandomSearchQuery(): string {
    const available = data.filter((query) => !searchedQueries.has(query));

    if (available.length === 0) {
      const randomIndex = Math.floor(Math.random() * data.length);
      return data[randomIndex];
    }

    const randomIndex = Math.floor(Math.random() * available.length);
    return available[randomIndex];
  }

  const scheduleSearches = async () => {
    if (!numSearches) {
      toast.info('Please enter the number of searches.');
      return;
    }
    if (!data || data.length === 0) {
      toast.error('No search queries found. Error in fetching data.');
      return;
    }

    const numSearchesInt = parseInt(numSearches, 10);
    if (isNaN(numSearchesInt) || numSearchesInt < 1 || numSearchesInt > 50) {
      toast.error('Number of searches must be between 1 and 50.');
      return;
    }

    isSearchingRef.current = true;
    setIsSearching(true);
    setProgress({ done: 0, total: numSearchesInt });
    toast(`Bing searches have been initiated with ${numSearchesInt} searches.`);

    let stopped = false;
    for (let i = 0; i < numSearchesInt; i++) {
      if (!isSearchingRef.current) {
        stopped = true;
        break;
      }

      const searchQuery = getRandomSearchQuery();
      const searchUrl = `https://www.bing.com/search?pglt=2083&q=${encodeURIComponent(
        searchQuery
      )}&FORM=ANNTA1&PC=U531`;

      // Abre a aba de forma síncrona (antes do await) para evitar bloqueio de pop-up
      const newTab = window.open(searchUrl, '_blank');
      if (newTab) {
        setOpenedWindows((prev) => new Set(prev).add(newTab));
        setSearchedQueries((prev) => new Set(prev).add(searchQuery));
        setProgress((prev) => ({ ...prev, done: prev.done + 1 }));
      } else {
        toast.error('Pop-up blocked. Please allow pop-ups for this site.');
        stopped = true;
        break;
      }

      await simulateSearch();
    }

    isSearchingRef.current = false;
    setIsSearching(false);

    if (stopped) {
      toast.info('Upcoming searches have been stopped.');
    } else {
      toast.success('All searches have been completed.', { autoClose: false });
    }
  };

  const handleNumSearchesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '') {
      setNumSearches('');
    } else {
      const num = parseInt(value, 10);
      if (!isNaN(num) && num >= 1 && num <= 50) {
        setNumSearches(value);
      }
    }
  };

  const stopSearches = () => {
    if (!isSearching) {
      toast('No searches are running.');
      return;
    }
    isSearchingRef.current = false;
    toast('Upcoming searches have been stopped.');
  };

  const closeAllTabsHandler = () => {
    if (openedWindows.size < 1) {
      toast('No tabs are open.');
      return;
    }
    openedWindows.forEach((searchWindow) => {
      try {
        searchWindow.close();
      } catch {
        // ignore
      }
    });
    setOpenedWindows(new Set<Window>());
    toast('All tabs are closed.');
  };

  return (
    <>
      <div className="font-sans flex flex-col items-center justify-center h-[calc(100vh-56px)] gap-4">
        <ToastContainer />
        <h1 className="text-center text-4xl font-bold text-orange-300">
          Bing Search Bot
        </h1>
        <Input
          label="Number of Searches:"
          type="number"
          id="numSearches"
          value={numSearches}
          min={1}
          max={50}
          onChange={handleNumSearchesChange}
        />
        {isSearching && (
          <p className="text-sm text-orange-200">
            Progress: {progress.done}/{progress.total}
          </p>
        )}
        <div className="flex justify-between gap-2 flex-row">
          <Button onClick={scheduleSearches} disabled={isSearching}>
            Start Searches
          </Button>
          <Button onClick={stopSearches} disabled={!isSearching}>
            Stop Searches
          </Button>
        </div>
        <Button onClick={closeAllTabsHandler} disabled={openedWindows.size < 1}>
          Close all Tabs
        </Button>
        <ModalContainer />
      </div>
      <footer className="text-center text-sm text-white flex flex-col justify-center items-center p-2">
        <span>
          Made with ❤️ by{' '}
          <a
            className="text-orange-300 cursor-pointer hover:text-orange-400"
            href="https://github.com/Arzzam"
            target="_blank"
            rel="noopener noreferrer"
          >
            Arzzam
          </a>
        </span>
        <div className="flex items-center justify-center">
          <span className="text-orange-300">
            Give a ⭐ on GitHub if you liked it!
          </span>
          <a
            href="https://github.com/Arzzam/bing-search-bot"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="ml-1 text-white hover:text-orange-300 w-4 h-4 cursor-pointer"
            >
              <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
              <path d="M9 18c-4.51 2-5-2-7-2" />
            </svg>
          </a>
        </div>
      </footer>
      <Analytics />
    </>
  );
}

export default App;
