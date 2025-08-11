import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, addDoc, getDocs, setDoc, onSnapshot, deleteDoc, query, where } from 'firebase/firestore';
import { ArrowLeft, Plus, BrainCircuit, BookOpen, FileText, Trash2, LogOut, Loader, Send, X, Star } from 'lucide-react';

// --- Firebase Configuration ---
// This configuration will be replaced by the environment's credentials.
const firebaseConfig = typeof __firebase_config !== 'undefined' 
    ? JSON.parse(__firebase_config) 
    : { apiKey: "YOUR_API_KEY", authDomain: "YOUR_AUTH_DOMAIN", projectId: "YOUR_PROJECT_ID" };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Main App Component ---
export default function App() {
    const [user, setUser] = useState(null);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [appId] = useState(typeof __app_id !== 'undefined' ? __app_id : 'default-opo-sapiens');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                try {
                    const token = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;
                    if (token) {
                        await signInWithCustomToken(auth, token);
                    } else {
                        await signInAnonymously(auth);
                    }
                } catch (error) {
                    console.error("Authentication Error:", error);
                }
            }
            setLoadingAuth(false);
        });
        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        await signOut(auth);
        setUser(null);
        // After logging out, sign in anonymously again to maintain a session
        try {
            await signInAnonymously(auth);
        } catch (error) {
            console.error("Anonymous Sign-In Error after Logout:", error);
        }
    };

    if (loadingAuth) {
        return (
            <div className="flex items-center justify-center h-screen bg-slate-900 text-white">
                <Loader className="animate-spin h-10 w-10" />
                <p className="ml-4 text-xl">Cargando OpoSapiens...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-900 text-white font-sans">
            <Navbar user={user} onLogout={handleLogout} />
            <main className="p-4 sm:p-6 md:p-8">
                {user ? <Dashboard userId={user.uid} appId={appId} /> : <p>Iniciando sesión...</p>}
            </main>
        </div>
    );
}

// --- Components ---

function Navbar({ user, onLogout }) {
    return (
        <header className="bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50 border-b border-slate-700">
            <div className="container mx-auto px-4 sm:px-6 md:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center space-x-4">
                        <BrainCircuit className="h-8 w-8 text-cyan-400" />
                        <div>
                            <h1 className="text-xl font-bold text-white">OpoSapiens</h1>
                            <p className="text-xs text-slate-400">Centro_Rol Huelva</p>
                        </div>
                    </div>
                    {user && (
                        <div className="flex items-center space-x-4">
                             <p className="text-sm text-slate-300 hidden sm:block">ID: {user.uid}</p>
                            <button
                                onClick={onLogout}
                                className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                            >
                                <LogOut className="h-4 w-4" />
                                <span>Salir</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

function Dashboard({ userId, appId }) {
    const [decks, setDecks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState('decks'); // 'decks', 'deck', 'study', 'ai_assistant'
    const [selectedDeck, setSelectedDeck] = useState(null);
    const [showCreateDeckModal, setShowCreateDeckModal] = useState(false);

    const decksCollectionPath = `artifacts/${appId}/users/${userId}/decks`;

    useEffect(() => {
        const q = query(collection(db, decksCollectionPath));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const decksData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setDecks(decksData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching decks:", error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [userId, appId, decksCollectionPath]);

    const handleCreateDeck = async (name, description) => {
        if (!name.trim()) return;
        try {
            await addDoc(collection(db, decksCollectionPath), {
                name,
                description,
                createdAt: new Date(),
                cardCount: 0
            });
            setShowCreateDeckModal(false);
        } catch (error) {
            console.error("Error creating deck:", error);
        }
    };

    const handleDeleteDeck = async (deckId) => {
        if (window.confirm("¿Seguro que quieres borrar este mazo y todas sus tarjetas? Esta acción no se puede deshacer.")) {
            try {
                // First delete all cards in the deck
                const cardsPath = `${decksCollectionPath}/${deckId}/cards`;
                const cardsSnapshot = await getDocs(collection(db, cardsPath));
                const deletePromises = cardsSnapshot.docs.map(doc => deleteDoc(doc.ref));
                await Promise.all(deletePromises);
                
                // Then delete the deck itself
                await deleteDoc(doc(db, decksCollectionPath, deckId));
                
                // If we are viewing the deleted deck, go back to the main deck list
                if(selectedDeck && selectedDeck.id === deckId) {
                    setView('decks');
                    setSelectedDeck(null);
                }

            } catch (error) {
                console.error("Error deleting deck: ", error);
            }
        }
    };

    const selectDeck = (deck) => {
        setSelectedDeck(deck);
        setView('deck');
    };

    const renderContent = () => {
        switch (view) {
            case 'deck':
                return <DeckView deck={selectedDeck} userId={userId} appId={appId} backToDecks={() => setView('decks')} />;
            case 'ai_assistant':
                return <AIAssistant userId={userId} appId={appId} backToDecks={() => setView('decks')} decks={decks} />;
            default:
                return (
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-white">Mis Mazos</h2>
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => setView('ai_assistant')}
                                    className="flex items-center justify-center bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-lg transition-transform transform hover:scale-105"
                                >
                                    <BrainCircuit className="h-5 w-5 mr-2" />
                                    Asistente IA
                                </button>
                                <button
                                    onClick={() => setShowCreateDeckModal(true)}
                                    className="flex items-center justify-center bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg transition-transform transform hover:scale-105"
                                >
                                    <Plus className="h-5 w-5 mr-2" />
                                    Crear Mazo
                                </button>
                            </div>
                        </div>
                        {loading ? (
                            <p>Cargando mazos...</p>
                        ) : decks.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                {decks.map(deck => (
                                    <DeckCard key={deck.id} deck={deck} onSelect={() => selectDeck(deck)} onDelete={() => handleDeleteDeck(deck.id)} />
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 px-6 bg-slate-800 rounded-lg">
                                <BookOpen className="mx-auto h-12 w-12 text-slate-500" />
                                <h3 className="mt-4 text-lg font-medium text-white">No tienes mazos todavía</h3>
                                <p className="mt-1 text-sm text-slate-400">Crea tu primer mazo o usa el Asistente IA para empezar.</p>
                            </div>
                        )}
                    </div>
                );
        }
    };

    return (
        <div className="container mx-auto">
            {renderContent()}
            {showCreateDeckModal && (
                <CreateDeckModal
                    onClose={() => setShowCreateDeckModal(false)}
                    onCreate={handleCreateDeck}
                />
            )}
        </div>
    );
}

function DeckCard({ deck, onSelect, onDelete }) {
    return (
        <div className="bg-slate-800 rounded-xl overflow-hidden shadow-lg hover:shadow-cyan-500/20 transition-all duration-300 flex flex-col">
            <div className="p-5 flex-grow" onClick={onSelect} role="button" tabIndex="0">
                <h3 className="font-bold text-lg text-white truncate">{deck.name}</h3>
                <p className="text-slate-400 text-sm mt-1 h-10 overflow-hidden">{deck.description || 'Sin descripción'}</p>
            </div>
            <div className="p-3 bg-slate-800/50 flex justify-between items-center">
                <p className="text-xs text-cyan-400 font-semibold">{deck.cardCount || 0} tarjetas</p>
                <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-slate-500 hover:text-red-500 transition-colors">
                    <Trash2 className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}

function DeckView({ deck, userId, appId, backToDecks }) {
    const [cards, setCards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateCardModal, setShowCreateCardModal] = useState(false);
    
    const cardsCollectionPath = `artifacts/${appId}/users/${userId}/decks/${deck.id}/cards`;
    const deckDocPath = `artifacts/${appId}/users/${userId}/decks/${deck.id}`;

    const updateCardCount = useCallback(async () => {
        const cardsSnapshot = await getDocs(collection(db, cardsCollectionPath));
        await setDoc(doc(db, deckDocPath), { cardCount: cardsSnapshot.size }, { merge: true });
    }, [cardsCollectionPath, deckDocPath]);

    useEffect(() => {
        const q = query(collection(db, cardsCollectionPath));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const cardsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCards(cardsData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching cards:", error);
            setLoading(false);
        });

        // Initial count update
        updateCardCount();

        return () => unsubscribe();
    }, [cardsCollectionPath, updateCardCount]);

    const handleCreateCard = async (front, back) => {
        if (!front.trim() || !back.trim()) return;
        try {
            await addDoc(collection(db, cardsCollectionPath), { front, back, createdAt: new Date() });
            setShowCreateCardModal(false);
            await updateCardCount(); // Update count after adding
        } catch (error) {
            console.error("Error creating card:", error);
        }
    };

    const handleDeleteCard = async (cardId) => {
        if (window.confirm("¿Borrar esta tarjeta?")) {
            try {
                await deleteDoc(doc(db, cardsCollectionPath, cardId));
                await updateCardCount(); // Update count after deleting
            } catch (error) {
                console.error("Error deleting card:", error);
            }
        }
    };

    return (
        <div>
            <button onClick={backToDecks} className="flex items-center space-x-2 mb-6 text-slate-300 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
                <span>Volver a mis mazos</span>
            </button>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-3xl font-bold text-white">{deck.name}</h2>
                    <p className="text-slate-400 mt-1">{deck.description}</p>
                </div>
                <button
                    onClick={() => setShowCreateCardModal(true)}
                    className="flex items-center justify-center bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-lg transition-transform transform hover:scale-105"
                >
                    <Plus className="h-5 w-5 mr-2" />
                    Añadir Tarjeta
                </button>
            </div>
            {loading ? (
                <p>Cargando tarjetas...</p>
            ) : cards.length > 0 ? (
                <div className="space-y-4">
                    {cards.map(card => (
                        <Flashcard key={card.id} card={card} onDelete={() => handleDeleteCard(card.id)} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 px-6 bg-slate-800 rounded-lg">
                    <FileText className="mx-auto h-12 w-12 text-slate-500" />
                    <h3 className="mt-4 text-lg font-medium text-white">Este mazo está vacío</h3>
                    <p className="mt-1 text-sm text-slate-400">Añade tu primera tarjeta para empezar a estudiar.</p>
                </div>
            )}
            {showCreateCardModal && (
                <CreateCardModal
                    onClose={() => setShowCreateCardModal(false)}
                    onCreate={handleCreateCard}
                />
            )}
        </div>
    );
}

function Flashcard({ card, onDelete }) {
    const [isFlipped, setIsFlipped] = useState(false);

    return (
        <div className="bg-slate-800 rounded-lg p-5 shadow-md flex justify-between items-start">
            <div className="flex-1 cursor-pointer" onClick={() => setIsFlipped(!isFlipped)}>
                <div className="text-slate-400 text-xs mb-2">{isFlipped ? 'RESPUESTA' : 'PREGUNTA'}</div>
                <p className="text-white text-lg">{isFlipped ? card.back : card.front}</p>
            </div>
            <button onClick={onDelete} className="ml-4 text-slate-500 hover:text-red-500 transition-colors">
                <Trash2 className="h-5 w-5" />
            </button>
        </div>
    );
}

function AIAssistant({ userId, appId, backToDecks, decks }) {
    const [text, setText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [generatedCards, setGeneratedCards] = useState([]);
    const [error, setError] = useState('');
    const [selectedDeckId, setSelectedDeckId] = useState('');

    useEffect(() => {
        if (decks.length > 0) {
            setSelectedDeckId(decks[0].id);
        }
    }, [decks]);

    const handleGenerateCards = async () => {
        if (!text.trim()) {
            setError('El texto no puede estar vacío.');
            return;
        }
        setIsLoading(true);
        setError('');
        setGeneratedCards([]);

        const prompt = `A partir del siguiente texto, genera un array de objetos JSON con flashcards de pregunta y respuesta. Cada objeto debe tener una clave "front" para la pregunta y "back" para la respuesta. Asegúrate de que las preguntas sean claras y las respuestas concisas y directas extraídas del texto. Genera un máximo de 10 flashcards. Texto: "${text}"`;
        
        const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
        const payload = {
            contents: chatHistory,
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            front: { type: "STRING" },
                            back: { type: "STRING" }
                        },
                        required: ["front", "back"]
                    }
                }
            }
        };

        try {
            const apiKey = ""; // Will be handled by the environment
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.candidates && result.candidates.length > 0) {
                const jsonText = result.candidates[0].content.parts[0].text;
                const parsedCards = JSON.parse(jsonText);
                setGeneratedCards(parsedCards);
            } else {
                throw new Error("No se recibieron tarjetas válidas de la IA.");
            }

        } catch (e) {
            console.error("Error generating cards:", e);
            setError("Hubo un error al generar las tarjetas. Por favor, inténtalo de nuevo. " + e.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddCardsToDeck = async () => {
        if (!selectedDeckId || generatedCards.length === 0) return;
        
        const cardsCollectionPath = `artifacts/${appId}/users/${userId}/decks/${selectedDeckId}/cards`;
        const deckDocPath = `artifacts/${appId}/users/${userId}/decks/${selectedDeckId}`;

        try {
            const addPromises = generatedCards.map(card => 
                addDoc(collection(db, cardsCollectionPath), {
                    ...card,
                    createdAt: new Date()
                })
            );
            await Promise.all(addPromises);

            // Update card count
            const cardsSnapshot = await getDocs(collection(db, cardsCollectionPath));
            await setDoc(doc(db, deckDocPath), { cardCount: cardsSnapshot.size }, { merge: true });

            alert(`${generatedCards.length} tarjetas añadidas al mazo con éxito!`);
            setGeneratedCards([]);
            setText('');
        } catch (error) {
            console.error("Error adding cards to deck:", error);
            alert("Hubo un error al añadir las tarjetas al mazo.");
        }
    };

    return (
        <div>
            <button onClick={backToDecks} className="flex items-center space-x-2 mb-6 text-slate-300 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
                <span>Volver</span>
            </button>
            <div className="bg-slate-800 rounded-lg p-6 md:p-8">
                <div className="flex items-center space-x-4 mb-4">
                    <BrainCircuit className="h-8 w-8 text-cyan-400" />
                    <div>
                        <h2 className="text-2xl font-bold text-white">Asistente IA para Flashcards</h2>
                        <p className="text-slate-400">Pega un texto de tu temario y la IA creará flashcards por ti.</p>
                    </div>
                </div>

                <textarea
                    className="w-full h-48 p-3 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-colors"
                    placeholder="Pega aquí el texto de tu oposición (ej: un artículo de una ley, un tema...)"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={isLoading}
                />
                <button
                    onClick={handleGenerateCards}
                    disabled={isLoading}
                    className="mt-4 w-full flex items-center justify-center bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-600 text-white font-bold py-3 px-4 rounded-lg transition-all transform hover:scale-105 disabled:scale-100"
                >
                    {isLoading ? <Loader className="animate-spin h-5 w-5 mr-2" /> : <Send className="h-5 w-5 mr-2" />}
                    {isLoading ? 'Generando...' : 'Generar Flashcards'}
                </button>
                {error && <p className="text-red-400 mt-4 text-sm">{error}</p>}

                {generatedCards.length > 0 && (
                    <div className="mt-8">
                        <h3 className="text-xl font-bold text-white mb-4">Tarjetas Generadas</h3>
                        <div className="space-y-3">
                            {generatedCards.map((card, index) => (
                                <div key={index} className="bg-slate-700/50 rounded-lg p-4">
                                    <p className="font-semibold text-cyan-300">P: {card.front}</p>
                                    <p className="text-slate-300 mt-1">R: {card.back}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-6 flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-900/50 rounded-lg">
                            <select
                                value={selectedDeckId}
                                onChange={(e) => setSelectedDeckId(e.target.value)}
                                className="w-full sm:w-auto flex-grow bg-slate-800 border border-slate-700 rounded-md py-2 px-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            >
                                {decks.map(deck => (
                                    <option key={deck.id} value={deck.id}>{deck.name}</option>
                                ))}
                            </select>
                            <button
                                onClick={handleAddCardsToDeck}
                                disabled={!selectedDeckId}
                                className="w-full sm:w-auto flex items-center justify-center bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                            >
                                <Plus className="h-5 w-5 mr-2" />
                                Añadir al Mazo Seleccionado
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}


// --- Modals ---

function CreateDeckModal({ onClose, onCreate }) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        onCreate(name, description);
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-md">
                <form onSubmit={handleSubmit}>
                    <div className="p-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white">Crear Nuevo Mazo</h3>
                            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white"><X/></button>
                        </div>
                        <div className="mt-4 space-y-4">
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Nombre del mazo (Ej: Constitución Española)"
                                className="w-full p-2 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                required
                            />
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Descripción (opcional)"
                                className="w-full p-2 h-24 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            />
                        </div>
                    </div>
                    <div className="bg-slate-700/50 px-6 py-3 flex justify-end">
                        <button type="submit" className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            Crear
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function CreateCardModal({ onClose, onCreate }) {
    const [front, setFront] = useState('');
    const [back, setBack] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        onCreate(front, back);
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-md">
                <form onSubmit={handleSubmit}>
                    <div className="p-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white">Crear Nueva Tarjeta</h3>
                            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white"><X/></button>
                        </div>
                        <div className="mt-4 space-y-4">
                            <textarea
                                value={front}
                                onChange={(e) => setFront(e.target.value)}
                                placeholder="Pregunta (Anverso)"
                                className="w-full p-2 h-24 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                required
                            />
                            <textarea
                                value={back}
                                onChange={(e) => setBack(e.target.value)}
                                placeholder="Respuesta (Reverso)"
                                className="w-full p-2 h-24 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                required
                            />
                        </div>
                    </div>
                    <div className="bg-slate-700/50 px-6 py-3 flex justify-end">
                        <button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            Guardar Tarjeta
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
