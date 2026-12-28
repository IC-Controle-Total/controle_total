import React, { useState, useEffect, useRef, useCallback } from 'react';
import { connect } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';
import { Button } from '@material-ui/core';
import KeyboardIcon from '@material-ui/icons/Keyboard';
import VolumeUpIcon from '@material-ui/icons/VolumeUp';
import SettingsIcon from '@material-ui/icons/Settings';
import HistoryIcon from '@material-ui/icons/History';
import DeleteIcon from '@material-ui/icons/Delete';
import CloudDownloadIcon from '@material-ui/icons/CloudDownload';
import CloudDoneIcon from '@material-ui/icons/CloudDone';
import CircularProgress from '@material-ui/core/CircularProgress';
import iconeCadeira from './cadeira.png';
import {
  speak,
  cancelSpeech
} from '../../providers/SpeechProvider/SpeechProvider.actions';
import './Home.css';
import '../../Keyboard/Keyboard.css';
import { getSuggestions, completeWord } from '../../Keyboard/suggestions';
import { getPersistor } from '../../store';
import {
  getOfflinePackageStatus,
  getOfflineSnapshotKey,
  prepareOfflinePackage
} from '../../services/offlinePackage';

const layoutTeclado = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', ';', ':', '?'],
  ['Á', 'À', 'Â', 'Ã', 'É', 'Ê', 'Í', 'Ó', 'Ô', 'Õ', 'Ú', 'Ü'],
  ['!', '@', '#', '$', '%', '&', '*', '(', ')', '/', "'", '"', '+', '_'],
  ['CAPS', 'ESPAÇO', 'APAGAR']
];

const isLetra = tecla => /^[A-ZÀ-ÖØ-Ý]$/.test(tecla);

function Home({ dispatch, output, boards, userId, isConnected }) {
  const history = useHistory();
  const location = useLocation();

  const getFraseFromRedux = () => {
    if (!output || output.length === 0) return '';
    return output.map(item => item.label || '').join(' ');
  };

  const [mostrarTeclado, setMostrarTeclado] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(1);
  const [isCapslock, setIsCapslock] = useState(false);
  const [offlinePackage, setOfflinePackage] = useState(null);
  const [offlineDownload, setOfflineDownload] = useState({
    status: 'idle',
    completed: 0,
    total: 0,
    message: ''
  });
  const offlineSnapshotKey = getOfflineSnapshotKey(boards);

  useEffect(
    () => {
      const savedPackage = getOfflinePackageStatus(userId, offlineSnapshotKey);
      setOfflinePackage(savedPackage);
      setOfflineDownload({
        status: savedPackage ? 'ready' : 'idle',
        completed: savedPackage?.imageCount || 0,
        total: savedPackage?.imageCount || 0,
        message: ''
      });
    },
    [userId, offlineSnapshotKey]
  );

  const [veioDosCards, setVeioDosCards] = useState(false);
  const [caminhoDeVolta, setCaminhoDeVolta] = useState('/board/main');

  const [fraseOriginal, setFraseOriginal] = useState(() => {
    return getFraseFromRedux();
  });

  const [textoDigitado, setTextoDigitado] = useState(() => {
    const frase = getFraseFromRedux();
    return frase ? frase + ' ' : '';
  });

  const [historico, setHistorico] = useState(() => {
    const salvo = localStorage.getItem('historicoFrases');
    return salvo ? JSON.parse(salvo) : [];
  });

  useEffect(
    () => {
      if (location.state && typeof location.state.frasePronta === 'string') {
        const textoInicial = location.state.frasePronta
          ? location.state.frasePronta + ' '
          : '';
        setFraseOriginal(location.state.frasePronta);
        setCaminhoDeVolta(location.state.returnPath || '/board/main');
        setTextoDigitado(textoInicial);
        setMostrarTeclado(true);
        setVeioDosCards(true);
        history.replace({ ...location, state: undefined });
      }
    },
    [location, history]
  );

  const falarFrase = (texto, salvar = true) => {
    if (!texto || texto.trim() === '') return;

    dispatch(cancelSpeech());
    dispatch(speak(texto));

    if (salvar) {
      setHistorico(prev => {
        const textoLimpo = texto.trim();
        if (prev.length > 0 && prev[0] === textoLimpo) return prev;
        const novoHistorico = [textoLimpo, ...prev].slice(0, 10);
        localStorage.setItem('historicoFrases', JSON.stringify(novoHistorico));
        return novoHistorico;
      });
    }
  };

  const removerFrase = indexParaRemover => {
    const novoHistorico = historico.filter((_, i) => i !== indexParaRemover);
    setHistorico(novoHistorico);
    localStorage.setItem('historicoFrases', JSON.stringify(novoHistorico));

    if (novoHistorico.length === 0) {
      setLinhaSel(layoutTeclado.length - 1);
      setColSel(0);
    } else if (linhaSel >= layoutTeclado.length + novoHistorico.length) {
      setLinhaSel(linhaSel - 1);
      setColSel(0);
    } else {
      setColSel(0);
    }
  };

  const irParaCards = () => {
    history.push({
      pathname: '/board/cards',
      state: {
        textoFinal: textoDigitado.trim(),
        fraseAntiga: fraseOriginal.trim()
      }
    });
  };

  const fecharTeclado = () => {
    if (veioDosCards) {
      history.push({
        pathname: caminhoDeVolta,
        state: {
          textoFinal: textoDigitado.trim(),
          fraseAntiga: fraseOriginal.trim()
        }
      });
    } else {
      setMostrarTeclado(false);
      setLinhaSel(0);
    }
  };

  const downloadOfflineContent = useCallback(
    async () => {
      setOfflineDownload({
        status: 'downloading',
        completed: 0,
        total: 0,
        message: ''
      });
      try {
        const persistor = getPersistor();
        if (persistor) await persistor.flush();

        const savedPackage = await prepareOfflinePackage({
          userId,
          boards,
          snapshotKey: offlineSnapshotKey,
          onProgress: ({ completed, total }) => {
            setOfflineDownload({
              status: 'downloading',
              completed,
              total,
              message: ''
            });
          }
        });

        setOfflinePackage(savedPackage);
        setOfflineDownload({
          status: 'ready',
          completed: savedPackage.imageCount,
          total: savedPackage.imageCount,
          message: ''
        });
      } catch (error) {
        setOfflinePackage(null);
        setOfflineDownload({
          status: 'error',
          completed: 0,
          total: 0,
          message: error.message
        });
      }
    },
    [boards, offlineSnapshotKey, userId]
  );

  const [linhaSel, setLinhaSel] = useState(0);
  const [colSel, setColSel] = useState(0);
  const [topoColSel, setTopoColSel] = useState(0);
  const lastEnterTime = useRef(0);
  const [sugestaoSel, setSugestaoSel] = useState(0);
  const sugestoes = getSuggestions(
    textoDigitado,
    [...historico, getFraseFromRedux()],
    isCapslock
  );

  const escolherSugestao = palavra => {
    setTextoDigitado(prev => completeWord(prev, palavra));
    setLinhaSel(0);
    setColSel(0);
    setSugestaoSel(0);
  };

  useEffect(
    () => {
      setSugestaoSel(0);
      if (linhaSel === -2 && sugestoes.length === 0) setLinhaSel(0);
    },
    [textoDigitado, isCapslock]
  );

  useEffect(
    () => {
      if (linhaSel !== -2) return;
      const selected = document.getElementById(
        `keyboard-suggestion-${sugestaoSel}`
      );
      if (selected && selected.scrollIntoView) {
        selected.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    },
    [linhaSel, sugestaoSel]
  );

  useEffect(
    () => {
      if (linhaSel >= layoutTeclado.length) {
        const indexHist = linhaSel - layoutTeclado.length;
        const el = document.getElementById(`hist-item-${indexHist}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    },
    [linhaSel]
  );

  const handleTeclaClick = (lIndex, cIndex, tecla) => {
    setLinhaSel(lIndex);
    setColSel(cIndex);
    setTopoColSel(0);

    if (tecla === 'CAPS') {
      setIsCapslock(prev => !prev);
    } else if (tecla === 'ESPAÇO') {
      setTextoDigitado(prev => prev + ' ');
    } else if (tecla === 'APAGAR') {
      setTextoDigitado(prev => prev.slice(0, -1));
    } else {
      const caractere =
        !isCapslock && isLetra(tecla) ? tecla.toLowerCase() : tecla;
      setTextoDigitado(prev => prev + caractere);
    }
  };

  useEffect(
    () => {
      const handleKeyDown = event => {
        if (
          ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Enter'].includes(
            event.key
          )
        ) {
          event.preventDefault();
        }

        if (mostrarTeclado) {
          // === NOVOS ATALHOS DO ARDUINO PARA O TECLADO ===
          if (event.key.toLowerCase() === 'v') {
            event.preventDefault();
            fecharTeclado();
            return;
          }
          if (event.key.toLowerCase() === 'f') {
            event.preventDefault();
            falarFrase(textoDigitado);
            return;
          }
          if (event.key === 'Backspace') {
            event.preventDefault();
            setTextoDigitado(prev => prev.slice(0, -1)); // Apaga a última letra
            return;
          }
          // ================================================

          const historyRowsStart = layoutTeclado.length;
          const maxLinha = historyRowsStart + historico.length - 1;

          if (linhaSel === -2) {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              const step = event.key === 'ArrowRight' ? 1 : -1;
              setSugestaoSel(
                prev => (prev + step + sugestoes.length) % sugestoes.length
              );
            } else if (event.key === 'ArrowUp') {
              setLinhaSel(-1);
              setTopoColSel(1);
            } else if (event.key === 'ArrowDown') {
              setLinhaSel(0);
              setColSel(0);
            } else if (event.key === 'Enter' && sugestoes[sugestaoSel]) {
              escolherSugestao(sugestoes[sugestaoSel]);
            }
            return;
          }

          if (event.key === 'ArrowUp') {
            if (linhaSel === -1) {
              if (topoColSel === 1) {
                setTopoColSel(0);
              } else {
                if (historico.length > 0) {
                  setLinhaSel(maxLinha);
                  setColSel(0);
                } else {
                  setLinhaSel(layoutTeclado.length - 1);
                  setColSel(0);
                }
              }
            } else if (linhaSel === 0) {
              setLinhaSel(sugestoes.length > 0 ? -2 : -1);
              setSugestaoSel(0);
              setTopoColSel(1);
            } else if (linhaSel === historyRowsStart) {
              setLinhaSel(historyRowsStart - 1);
              setColSel(0);
            } else {
              const novaLinha = linhaSel - 1;
              setLinhaSel(novaLinha);
              if (novaLinha < historyRowsStart) {
                setColSel(prev =>
                  Math.min(prev, layoutTeclado[novaLinha].length - 1)
                );
              }
            }
          } else if (event.key === 'ArrowDown') {
            if (linhaSel === -1) {
              if (topoColSel === 0) {
                setTopoColSel(1);
              } else {
                setLinhaSel(sugestoes.length > 0 ? -2 : 0);
                setSugestaoSel(0);
                setColSel(0);
              }
            } else if (linhaSel === historyRowsStart - 1) {
              if (historico.length > 0) {
                setLinhaSel(historyRowsStart);
                setColSel(0);
              } else {
                setLinhaSel(-1);
                setTopoColSel(0);
              }
            } else if (linhaSel >= historyRowsStart && linhaSel < maxLinha) {
              setLinhaSel(linhaSel + 1);
              setColSel(0);
            } else if (linhaSel === maxLinha) {
              setLinhaSel(-1);
              setTopoColSel(0);
            } else {
              const novaLinha = linhaSel + 1;
              setLinhaSel(novaLinha);
              if (novaLinha < historyRowsStart) {
                setColSel(prev =>
                  Math.min(prev, layoutTeclado[novaLinha].length - 1)
                );
              }
            }
          } else if (event.key === 'ArrowLeft') {
            if (linhaSel === -1) {
              setTopoColSel(prev => (prev === 1 ? 0 : 1));
            } else if (linhaSel >= historyRowsStart) {
              setColSel(prev => (prev === 0 ? 1 : 0));
            } else {
              const totalColunas = layoutTeclado[linhaSel].length;
              setColSel(prev => (prev > 0 ? prev - 1 : totalColunas - 1));
            }
          } else if (event.key === 'ArrowRight') {
            if (linhaSel === -1) {
              setTopoColSel(prev => (prev === 0 ? 1 : 0));
            } else if (linhaSel >= historyRowsStart) {
              setColSel(prev => (prev === 0 ? 1 : 0));
            } else {
              const totalColunas = layoutTeclado[linhaSel].length;
              setColSel(prev => (prev < totalColunas - 1 ? prev + 1 : 0));
            }
          } else if (event.key === 'Enter') {
            if (linhaSel === -1) {
              if (topoColSel === 0) fecharTeclado();
              else if (topoColSel === 1) falarFrase(textoDigitado);
            } else if (linhaSel >= historyRowsStart) {
              const indexHistorico = linhaSel - historyRowsStart;
              if (colSel === 0) {
                falarFrase(historico[indexHistorico], false);
              } else if (colSel === 1) {
                removerFrase(indexHistorico);
              }
            } else {
              const tecla = layoutTeclado[linhaSel][colSel];
              handleTeclaClick(linhaSel, colSel, tecla);
            }
          }
          return;
        }

        if (event.key === 'Enter') {
          const agora = Date.now();
          if (agora - lastEnterTime.current < 400) return;
          lastEnterTime.current = agora;

          if (focusedIndex === 0) {
            history.push('/settings/configuracoes');
          } else if (focusedIndex === 1) {
            setMostrarTeclado(true);
            setLinhaSel(0);
            setColSel(0);
            setTopoColSel(0);
          } else if (focusedIndex === 2) {
            irParaCards();
          } else if (focusedIndex === 3) {
            downloadOfflineContent();
          }
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          setFocusedIndex(prevIndex => (prevIndex < 3 ? prevIndex + 1 : 0));
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          setFocusedIndex(prevIndex => (prevIndex > 0 ? prevIndex - 1 : 3));
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    },
    [
      mostrarTeclado,
      focusedIndex,
      linhaSel,
      colSel,
      topoColSel,
      textoDigitado,
      history,
      isCapslock,
      veioDosCards,
      fraseOriginal,
      caminhoDeVolta,
      historico,
      sugestaoSel,
      downloadOfflineContent
    ]
  );

  const getButtonStyle = index => {
    const isFocused = focusedIndex === index;
    return isFocused
      ? {
          outline: '6px solid #0055ff',
          outlineOffset: '4px',
          borderRadius: '5px',
          transform: 'scale(1.05)',
          transition: '0.2s',
          zIndex: 10
        }
      : { transition: '0.2s' };
  };

  return (
    <div className="home-container">
      <style>
        {`
          .historico-scrollbar::-webkit-scrollbar { width: 8px; }
          .historico-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.4); border-radius: 10px; }
          .historico-scrollbar::-webkit-scrollbar-thumb { background: #0a2540; border-radius: 10px; }
          .historico-scrollbar::-webkit-scrollbar-thumb:hover { background: #0056b3; }
        `}
      </style>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '20px',
          marginBottom: '60px'
        }}
      >
        <img
          src={iconeCadeira}
          alt="Ícone Cadeira de Rodas"
          style={{
            width: '100px',
            height: 'auto',
            filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.15))'
          }}
        />
        <h1 className="home-title" style={{ margin: 0 }}>
          Controle Total
        </h1>
      </div>

      <Button
        variant="contained"
        className="home-settings-button"
        startIcon={<SettingsIcon />}
        onClick={() => history.push('/settings/configuracoes')}
        style={{
          position: 'fixed',
          top: '30px',
          left: '30px',
          zIndex: 9999,
          border: focusedIndex === 0 ? '4px solid #ffcc00' : 'none',
          transform: focusedIndex === 0 ? 'scale(1.1)' : 'scale(1)',
          transition: 'all 0.1s ease',
          backgroundColor: '#00bcd4',
          color: '#ffffff',
          borderRadius: '50px',
          padding: '12px 25px',
          fontSize: '1.2rem',
          textTransform: 'none',
          boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.1)'
        }}
      >
        Configurações
      </Button>

      <Button
        variant="contained"
        className="home-offline-button"
        startIcon={
          offlineDownload.status === 'downloading' ? (
            <CircularProgress size={20} color="inherit" />
          ) : offlinePackage ? (
            <CloudDoneIcon />
          ) : (
            <CloudDownloadIcon />
          )
        }
        disabled={
          !userId || !isConnected || offlineDownload.status === 'downloading'
        }
        title={
          !userId
            ? 'Entre na sua conta para preparar seus boards.'
            : !isConnected
            ? 'Conecte-se à internet para preparar os boards.'
            : offlinePackage
            ? 'Seus boards e imagens estão disponíveis neste dispositivo.'
            : 'Baixe seus boards e imagens para usar o app sem internet.'
        }
        aria-label={
          offlineDownload.status === 'downloading'
            ? `Preparando para uso offline: ${
                offlineDownload.total
                  ? Math.round(
                      (offlineDownload.completed / offlineDownload.total) * 100
                    )
                  : 0
              }%`
            : offlinePackage
            ? 'Offline pronto. Atualizar pacote offline.'
            : 'Preparar boards para usar offline.'
        }
        onClick={downloadOfflineContent}
        style={getButtonStyle(3)}
      >
        {offlineDownload.status === 'downloading'
          ? offlineDownload.total
            ? `${Math.round(
                (offlineDownload.completed / offlineDownload.total) * 100
              )}%`
            : 'Preparando'
          : offlineDownload.status === 'error'
          ? 'Tentar novamente'
          : offlinePackage
          ? 'Offline pronto'
          : 'Baixar offline'}
      </Button>

      {(offlineDownload.status === 'error' || !userId || !isConnected) && (
        <div className="home-offline-feedback" role="status" aria-live="polite">
          {!userId
            ? 'Entre na sua conta para preparar seus boards.'
            : !isConnected
            ? 'Conecte-se à internet para preparar os boards.'
            : offlineDownload.message}
        </div>
      )}

      <div className="home-button-group">
        <Button
          variant="contained"
          className="home-button"
          startIcon={<KeyboardIcon />}
          onClick={() => {
            setMostrarTeclado(true);
            setLinhaSel(0);
            setColSel(0);
            setTopoColSel(0);
          }}
          style={getButtonStyle(1)}
        >
          Teclado
        </Button>
        <Button
          variant="contained"
          className="home-button"
          startIcon={<VolumeUpIcon />}
          onClick={irParaCards}
          style={getButtonStyle(2)}
        >
          Cards
        </Button>
      </div>

      {mostrarTeclado && (
        <div
          className="keyboard-screen"
          role="dialog"
          aria-modal="true"
          aria-labelledby="keyboard-title"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            boxSizing: 'border-box',
            overflowY: 'auto',
            background: 'linear-gradient(180deg, #a2e9f3 0%, #76d7e5 100%)',
            zIndex: 999999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: 'clamp(8px, 1.5vw, 20px)'
          }}
        >
          <button
            onClick={fecharTeclado}
            style={{
              position: 'absolute',
              top: '20px',
              left: '20px',
              padding: '12px 24px',
              fontSize: '16px',
              cursor: 'pointer',
              borderRadius: '6px',
              border:
                linhaSel === -1 && topoColSel === 0
                  ? '4px solid #ffcc00'
                  : '4px solid transparent',
              backgroundColor:
                linhaSel === -1 && topoColSel === 0 ? '#0056b3' : '#ffffff',
              color:
                linhaSel === -1 && topoColSel === 0 ? '#ffffff' : '#0a2540',
              transform: 'none',
              transition: 'all 0.1s ease',
              fontWeight: 'bold',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}
          >
            ← Voltar
          </button>

          <h2
            id="keyboard-title"
            style={{
              marginBottom: '12px',
              marginTop: '60px',
              color: '#0a2540',
              fontSize: '32px',
              fontWeight: '900',
              textShadow: '1px 1px 3px rgba(0,0,0,0.15)',
              visibility: sugestoes.length > 0 ? 'hidden' : 'visible'
            }}
          >
            Teclado Interativo
          </h2>

          <div
            style={{
              display: 'flex',
              gap: '12px',
              width: '100%',
              marginBottom: '12px',
              flexShrink: 0,
              alignItems: 'center'
            }}
          >
            <div
              className="keyboard-phrase"
              style={{
                flex: 1,
                minWidth: 0,
                whiteSpace: 'pre-wrap',
                backgroundColor: '#ffffff',
                color: '#000000',
                fontSize: '28px',
                padding: '15px',
                borderRadius: '8px',
                minHeight: '50px',
                textAlign: 'center',
                wordBreak: 'break-word',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}
            >
              {textoDigitado || (
                <span style={{ color: '#aaaaaa', fontSize: '20px' }}>
                  Use as setas para navegar e Enter para digitar...
                </span>
              )}
            </div>
            <button
              className="keyboard-speak"
              onClick={() => falarFrase(textoDigitado)}
              style={{
                padding: '15px 25px',
                fontSize: '20px',
                cursor: 'pointer',
                borderRadius: '8px',
                border:
                  linhaSel === -1 && topoColSel === 1
                    ? '4px solid #ffcc00'
                    : '4px solid transparent',
                backgroundColor:
                  linhaSel === -1 && topoColSel === 1 ? '#0056b3' : '#28a745',
                color: '#ffffff',
                transform: 'none',
                transition: 'all 0.1s ease',
                fontWeight: 'bold',
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}
            >
              🔊 Falar
            </button>
          </div>

          {sugestoes.length > 0 && (
            <div
              className="keyboard-suggestions"
              role="group"
              aria-label="Sugestões de palavras"
            >
              {sugestoes.map((palavra, index) => (
                <button
                  key={palavra}
                  id={`keyboard-suggestion-${index}`}
                  className="keyboard-suggestion"
                  data-selected={linhaSel === -2 && sugestaoSel === index}
                  onClick={() => escolherSugestao(palavra)}
                >
                  {palavra}
                </button>
              ))}
            </div>
          )}

          <div className="keyboard-keys">
            {layoutTeclado.map((linha, lIndex) => (
              <div key={lIndex} className="keyboard-row">
                {linha.map((tecla, cIndex) => {
                  const estaSelecionada =
                    linhaSel === lIndex && colSel === cIndex;
                  let labelTecla = tecla;
                  if (tecla === 'CAPS')
                    labelTecla = isCapslock ? '⬆ MAIÚS' : '⬇ minús';
                  else if (!isCapslock && isLetra(tecla))
                    labelTecla = tecla.toLowerCase();

                  return (
                    <button
                      key={cIndex}
                      className={`keyboard-key${
                        tecla === 'ESPAÇO' ? ' keyboard-space' : ''
                      }`}
                      aria-label={labelTecla}
                      aria-pressed={tecla === 'CAPS' ? isCapslock : undefined}
                      onClick={() => handleTeclaClick(lIndex, cIndex, tecla)}
                      style={{
                        padding: '8px 2px',
                        fontSize: 'clamp(14px, 2vw, 30px)',
                        borderRadius: '6px',
                        border: estaSelecionada
                          ? '4px solid #ffcc00'
                          : '4px solid transparent',
                        backgroundColor: estaSelecionada
                          ? '#0056b3'
                          : '#ffffff',
                        color: estaSelecionada ? '#ffffff' : '#0a2540',
                        transition: 'all 0.1s ease',
                        fontWeight: estaSelecionada ? 'bold' : 'normal',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        cursor: 'pointer'
                      }}
                    >
                      {labelTecla}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div
            style={{
              width: '100%',
              boxSizing: 'border-box',
              flexShrink: 0,
              backgroundColor: 'rgba(255, 255, 255, 0.65)',
              borderRadius: '16px',
              padding: '12px',
              marginTop: '12px',
              marginBottom: '0',
              boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '15px',
                color: '#0a2540'
              }}
            >
              <HistoryIcon fontSize="large" />
              <h3 style={{ margin: 0, fontSize: '22px', fontWeight: '900' }}>
                Frases Rápidas
              </h3>
            </div>

            <div
              className="historico-scrollbar"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '18vh',
                overflowY: 'auto',
                paddingRight: '10px'
              }}
            >
              {historico.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    color: '#0a2540',
                    fontStyle: 'italic',
                    padding: '20px 0',
                    fontSize: '18px',
                    fontWeight: 'bold'
                  }}
                >
                  Suas frases salvas aparecerão aqui depois que você falar.
                </div>
              ) : (
                historico.map((frase, index) => {
                  const isHistRow = linhaSel === layoutTeclado.length + index;
                  const isSpeakSelected = isHistRow && colSel === 0;
                  const isDeleteSelected = isHistRow && colSel === 1;

                  return (
                    <div
                      key={index}
                      id={`hist-item-${index}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 20px',
                        backgroundColor: isHistRow ? '#f0f8ff' : '#ffffff',
                        borderRadius: '12px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                        transition: 'all 0.1s ease'
                      }}
                    >
                      <span
                        style={{
                          fontSize: '18px',
                          fontWeight: 'bold',
                          color: '#0a2540',
                          flex: 1,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginRight: '15px'
                        }}
                      >
                        {frase}
                      </span>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            falarFrase(frase, false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '8px 16px',
                            backgroundColor: isSpeakSelected
                              ? '#0056b3'
                              : '#e0f7fa',
                            color: isSpeakSelected ? '#ffffff' : '#0056b3',
                            border: isSpeakSelected
                              ? '4px solid #ffcc00'
                              : '4px solid transparent',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            transition: 'all 0.1s ease'
                          }}
                        >
                          <VolumeUpIcon style={{ marginRight: '5px' }} /> Falar
                        </button>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            removerFrase(index);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '8px 12px',
                            backgroundColor: isDeleteSelected
                              ? '#d32f2f'
                              : '#ffebee',
                            color: isDeleteSelected ? '#ffffff' : '#d32f2f',
                            border: isDeleteSelected
                              ? '4px solid #ffcc00'
                              : '4px solid transparent',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.1s ease'
                          }}
                        >
                          <DeleteIcon />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const mapStateToProps = state => ({
  output: state.board ? state.board.output : [],
  boards: state.board ? state.board.boards : [],
  userId: state.app?.userData?.id,
  isConnected: state.app ? state.app.isConnected : false
});

export default connect(mapStateToProps)(Home);
