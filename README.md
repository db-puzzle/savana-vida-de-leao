# Savana — Vida de Leão

Primeira versão de um jogo de sobrevivência em terceira pessoa, em português, para computador. Você controla um leão solitário em uma savana 3D com terreno, capim, acácias e um pequeno lago.

## Jogar localmente

Requer Python 3 para servir os arquivos. Na pasta deste projeto, execute `npm start` ou `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist` e abra http://127.0.0.1:4173 no navegador. Node não é necessário para o jogo; o comando Python funciona sozinho. Não abra o HTML diretamente por `file://`, pois os módulos JavaScript precisam de um servidor HTTP.

## Controles

| Tecla | Ação |
| --- | --- |
| W / S | Andar para frente / para trás |
| A / D | Virar à esquerda / à direita |
| Shift + W | Correr |
| C | Alternar espreita |
| Espaço | Dar o bote |
| E | Comer a presa abatida quando estiver perto |
| Esc | Pausar / continuar |

Chegue perto das gazelas e zebras abaixado, de preferência no capim alto. Corra apenas na hora de atacar. O bote custa energia e só alcança presas próximas, à frente do leão. Comer repõe o medidor de fome. Descansar recupera energia. Búfalos, girafas, hienas e crocodilos se defendem; evite abordá-los. A partida termina quando o medidor de fome chega a zero. É possível recomeçar pelo menu.

## Escopo desta versão

- Modelos 3D procedurais simplificados, luz natural, sombras, animação de caminhada e vegetação ao vento.
- Um jogador; seis tipos de animais; 26 animais no mapa.
- Fome, energia, caça, fuga das presas, alimentação, defesa dos animais maiores e contagem de sobrevivência.
- Som ambiente opcional, criado no navegador, desativado inicialmente.
- Sem sangue, conta própria, compras, coleta de dados ou dependência de CDN em tempo de execução.
- A partida não é salva ao fechar ou recarregar a página.
- Exige navegador com WebGL 2. Não inclui controles para celular.

## Verificação

Execute `npm test` (Node 18 ou superior). Os testes validam pausa, energia, camuflagem, alcance e direção do bote, caçada, alimentação, defesa, morte, reinício e limites físicos do mapa.

`dist/core.js` contém a simulação independente de renderização. `dist/main.js` contém o cenário, animais, câmera, interface, áudio e entrada. Three.js 0.170.0 é incluído localmente em `dist/vendor/`, sob licença MIT.
