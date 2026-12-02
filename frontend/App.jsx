import { useEffect, useState } from "react";
import "./App.css";

// This is a simplified view of the Java code.
// Java sends the steps that determine which line is highlighted.
const javaCode = [
    "if (outsideMaze || wall || alreadyOnPath) {",
    "    return false;",
    "}",
    "",
    "path[row][col] = 1;",
    "",
    "if (row == 5 && col == 5) {",
    "    printPath();",
    "}",
    "solveMaze(row + 1, col); // down",
    "solveMaze(row, col + 1); // right",
    "solveMaze(row - 1, col); // up",
    "solveMaze(row, col - 1); // left",
    "",
    "path[row][col] = 0; // backtrack",
    "return false;",
];

function App() {
    // Data received from the Java server.
    const [journey, setJourney] = useState(null);

    const [loading, setLoading] = useState(true);

    const [connectionError, setConnectionError] = useState("");

    // Changing this value makes React try the request again.
    const [reloadKey, setReloadKey] = useState(0);

    // Animation controls.
    const [step, setStep] = useState(-1);

    const [isRunning, setIsRunning] = useState(false);

    const [speed, setSpeed] = useState(400);

    const [selectedRoute, setSelectedRoute] = useState(null);

    /*
     * Ask the Java server for:
     *
     * - The maze
     * - The animation steps
     * - The discovered routes
     * - The Java execution time
     */
    useEffect(() => {
        const controller = new AbortController();

        setLoading(true);
        setConnectionError("");

        fetch("http://127.0.0.1:7079/api/journey", {
            signal: controller.signal,
        })
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Could not load the maze");
                }

                return response.json();
            })
            .then((data) => {
                setJourney(data);

                setStep(-1);

                setSelectedRoute(null);

                setIsRunning(false);

                setLoading(false);
            })
            .catch((error) => {
                if (error.name === "AbortError") {
                    return;
                }

                setJourney(null);

                setConnectionError(
                    "Could not connect to Java. Run MazeServer.java in IntelliJ, then press Try again."
                );

                setLoading(false);
            });

        return () => {
            controller.abort();
        };
    }, [reloadKey]);

    // Use safe empty values while waiting for Java.
    const data = journey ?? {
        maze: [],
        events: [],
        routes: [],
        timeInNanoseconds: null,
    };

    const currentEvent = data.events[step];

    const isFinished =
        data.events.length > 0 &&
        step >= data.events.length - 1;

    const foundRoutes = currentEvent?.foundRoutes ?? 0;

    // Display a selected route, or Pip's current trail.
    const visiblePath =
        selectedRoute !== null
            ? data.routes[selectedRoute]
            : currentEvent?.path ?? [];

    const currentPosition =
        selectedRoute === null && currentEvent?.path.length > 0
            ? currentEvent.path[currentEvent.path.length - 1]
            : null;

    /*
     * Play one recorded step at a time.
     *
     * The search has already been calculated by Java.
     * This timer only controls the animation speed.
     */
    useEffect(() => {
        if (!isRunning) {
            return;
        }

        if (isFinished) {
            setIsRunning(false);
            return;
        }

        const timer = setTimeout(() => {
            setStep((previousStep) => previousStep + 1);
        }, speed);

        return () => clearTimeout(timer);
    }, [isRunning, isFinished, speed, step]);

    function startAdventure() {
        if (!journey) {
            return;
        }

        if (isFinished) {
            setStep(-1);
        }

        setSelectedRoute(null);
        setIsRunning(true);
    }

    function stopAdventure() {
        setIsRunning(false);
    }

    function resetAdventure() {
        setIsRunning(false);
        setStep(-1);
        setSelectedRoute(null);
    }

    function nextStep() {
        if (!journey) {
            return;
        }

        setIsRunning(false);
        setSelectedRoute(null);

        setStep((previousStep) =>
            Math.min(
                previousStep + 1,
                data.events.length - 1
            )
        );
    }

    function showRoute(index) {
        setIsRunning(false);
        setSelectedRoute(index);
    }

    function retryConnection() {
        setReloadKey((previous) => previous + 1);
    }

    function isOnPath(row, col) {
        return visiblePath.some(
            ([pathRow, pathCol]) =>
                pathRow === row && pathCol === col
        );
    }

    function isPipHere(row, col) {
        return (
            currentPosition &&
            currentPosition[0] === row &&
            currentPosition[1] === col
        );
    }

    function getStatus() {
        if (loading) {
            return "Connecting to Java...";
        }

        if (connectionError) {
            return "Java backend unavailable";
        }

        if (selectedRoute !== null) {
            return `Viewing route ${selectedRoute + 1}`;
        }

        if (isFinished) {
            return "Adventure complete";
        }

        if (isRunning) {
            return "Exploring the maze";
        }

        if (step < 0) {
            return "Ready for an adventure";
        }

        return "Paused";
    }

    function getStoryTitle() {
        if (loading) return "Getting ready...";
        if (connectionError) return "Pip needs a connection";
        if (selectedRoute !== null) return "A route to remember";
        if (currentEvent?.type === "found") return "A little celebration!";
        if (isFinished) return "What an adventure!";
        if (step < 0) return "Ready, explorer?";
        if (currentEvent?.type === "blocked") return "A little obstacle";
        if (currentEvent?.type === "backtrack") return "Time to backtrack";
        if (currentEvent?.type === "try") return "Which way next?";

        return "One step at a time";
    }

    function getStoryText() {
        if (loading) {
            return "Pip is waiting for the Java backend to prepare the maze.";
        }

        if (connectionError) {
            return "Start MazeServer.java in IntelliJ, then click Try again.";
        }

        if (selectedRoute !== null) {
            return `This is route ${
                selectedRoute + 1
            }. Every glowing square is part of Pip's journey to the star.`;
        }

        if (currentEvent) {
            return currentEvent.message;
        }

        return (
            "Press start and follow Pip through the garden. " +
            "When a path ends, Pip will step back and try another one."
        );
    }

    return (
        <div className="app">
            <header className="topbar">
                <div className="brand">
                    <span className="brand-icon">✦</span>

                    <span>THE LITTLE LOGIC CLUB</span>
                </div>

                <div className="topbar-note">
                    A maze with a little magic <span>✳</span>
                </div>
            </header>

            <main>
                <section className="intro">
                    <div className="intro-text">
                        <p className="eyebrow">
                            ✳ LEARN BY EXPLORING
                        </p>

                        <h1>
                            Every wrong turn
                            <br />
                            <em>tells a story.</em>
                        </h1>

                        <p className="intro-description">
                            Help Pip find every way through the garden. Along the way,
                            see how trying, turning back, and trying again can solve a
                            maze.
                        </p>
                    </div>

                    <div className="intro-decoration">
                        <span>✷</span>

                        <p>
                            NO COMPUTER SCIENCE
                            <br />
                            DEGREE REQUIRED
                        </p>
                    </div>
                </section>

                <section className="workspace">
                    <div className="maze-panel">
                        <div className="panel-heading">
                            <div>
                                <p className="small-label">
                                    THE GARDEN MAZE ✦
                                </p>

                                <h2>
                                    Let's find a way through.
                                </h2>
                            </div>

                            <div className="status">
                <span
                    className={
                        isRunning
                            ? "status-dot active"
                            : "status-dot"
                    }
                />

                                {getStatus()}
                            </div>
                        </div>

                        {connectionError && (
                            <div className="backend-error" role="alert">
                                <p>{connectionError}</p>

                                <button
                                    className="return-button"
                                    onClick={retryConnection}
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        <div className="maze-container">
                            <div
                                className="maze"
                                role="grid"
                                aria-label="Six by six garden maze"
                            >
                                {data.maze.map((row, rowIndex) =>
                                        row.map((cell, colIndex) => {
                                            const onPath = isOnPath(
                                                rowIndex,
                                                colIndex
                                            );

                                            const pipHere = isPipHere(
                                                rowIndex,
                                                colIndex
                                            );

                                            const isBlockedCell =
                                                selectedRoute === null &&
                                                currentEvent?.type === "blocked" &&
                                                currentEvent.row === rowIndex &&
                                                currentEvent.col === colIndex;

                                            return (
                                                <div
                                                    key={`${rowIndex}-${colIndex}`}
                                                    role="gridcell"
                                                    aria-label={`Row ${rowIndex}, column ${colIndex}, ${
                                                        cell === 0 ? "hedge" : "open path"
                                                    }${pipHere ? ", Pip is here" : ""}`}
                                                    className={[
                                                        "maze-cell",
                                                        cell === 0 ? "wall" : "open",
                                                        onPath ? "path" : "",
                                                        isBlockedCell ? "blocked" : "",
                                                    ].join(" ")}
                                                >
                                                    {cell === 0 && (
                                                        <span className="flower">
                            ✿
                          </span>
                                                    )}

                                                    {onPath && (
                                                        <span className="path-sparkle">
                            ✦
                          </span>
                                                    )}

                                                    {rowIndex === 0 && colIndex === 0 && (
                                                        <span className="house">
                            ⌂
                          </span>
                                                    )}

                                                    {rowIndex === data.maze.length - 1 &&
                                                        colIndex === row.length - 1 && (
                                                            <span className="star">
                              ★
                            </span>
                                                        )}

                                                    {pipHere && (
                                                        <span
                                                            className="pip"
                                                            aria-hidden="true"
                                                        >
                            🐛
                          </span>
                                                    )}
                                                </div>
                                            );
                                        })
                                )}
                            </div>

                            <div className="maze-side-text">
                                A TINY WORLD OF POSSIBILITIES ✦
                            </div>
                        </div>

                        <div className="legend">
              <span>
                <i className="legend-pip">●</i>
                Pip, the explorer
              </span>

                            <span>
                <i className="legend-path" />
                Current trail
              </span>

                            <span>
                <i className="legend-wall" />
                Hedge
              </span>

                            <span>
                <i className="legend-star">★</i>
                Finish
              </span>
                        </div>

                        <div className="controls">
                            <div className="control-buttons">
                                {!isRunning ? (
                                    <button
                                        className="start-button"
                                        onClick={startAdventure}
                                        disabled={!journey || loading}
                                    >
                                        ▶{" "}
                                        {isFinished
                                            ? "Start again"
                                            : step < 0
                                                ? "Start adventure"
                                                : "Continue adventure"}
                                    </button>
                                ) : (
                                    <button
                                        className="start-button"
                                        onClick={stopAdventure}
                                    >
                                        Ⅱ Stop adventure
                                    </button>
                                )}

                                <button
                                    className="reset-button"
                                    onClick={resetAdventure}
                                >
                                    ↺ Reset
                                </button>

                                <button
                                    className="step-button"
                                    onClick={nextStep}
                                    disabled={
                                        isFinished || !journey || loading
                                    }
                                >
                                    Step once
                                </button>
                            </div>

                            <label className="speed-control">
                                SPEED

                                <select
                                    value={speed}
                                    onChange={(event) =>
                                        setSpeed(Number(event.target.value))
                                    }
                                >
                                    <option value={850}>
                                        Relaxed
                                    </option>

                                    <option value={400}>
                                        Just right
                                    </option>

                                    <option value={100}>
                                        Zoomies
                                    </option>
                                </select>
                            </label>
                        </div>
                    </div>

                    <aside className="side-panel">
                        <div className="story-card">
                            <p className="small-label">
                                PIP'S FIELD NOTES ✳
                            </p>

                            <span className="story-decoration">
                ✺
              </span>

                            <h3>{getStoryTitle()}</h3>

                            <p
                                className="story-text"
                                aria-live="polite"
                            >
                                {getStoryText()}
                            </p>

                            <p className="story-footer">
                                ✧ TRY · EXPLORE · TRY AGAIN
                            </p>
                        </div>

                        <div className="routes-card">
                            <div className="routes-heading">
                                <div>
                                    <p className="small-label">
                                        THE COLLECTION
                                    </p>

                                    <h3>Paths found</h3>
                                </div>

                                <div className="route-counter">
                                    {foundRoutes}

                                    <span>
                    {" "} / {data.routes.length}
                  </span>
                                </div>
                            </div>

                            <p className="routes-description">
                                Every route reaches the same star, but takes its own
                                winding way.
                            </p>

                            <div className="timer-display">
                                <span>Java execution time</span>

                                <strong>
                                    {data.timeInNanoseconds === null
                                        ? "Waiting for Java..."
                                        : !isFinished
                                            ? "Finish the maze to see the time"
                                            : `${data.timeInNanoseconds.toLocaleString()} ns`}
                                </strong>
                            </div>

                            <div className="route-list">
                                {data.routes.map((route, index) => {
                                    const discovered = index < foundRoutes;

                                    return (
                                        <button
                                            key={index}
                                            className={`route-button ${
                                                selectedRoute === index
                                                    ? "selected"
                                                    : ""
                                            }`}
                                            disabled={!discovered}
                                            onClick={() => showRoute(index)}
                                        >
                      <span className="route-icon">
                        {discovered ? "✿" : "✧"}
                      </span>

                                            <span className="route-details">
                        <strong>
                          Route{" "}
                            {String(index + 1).padStart(2, "0")}
                        </strong>

                        <small>
                          {discovered
                              ? `${route.length - 1} steps · click to view`
                              : "Waiting to be discovered"}
                        </small>
                      </span>

                                            <span className="route-check">
                        {discovered ? "✓" : "·"}
                      </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {selectedRoute !== null && (
                                <button
                                    className="return-button"
                                    onClick={() => setSelectedRoute(null)}
                                >
                                    Return to the adventure
                                </button>
                            )}
                        </div>
                    </aside>
                </section>

                <section className="code-section">
                    <div className="code-heading">
                        <div>
                            <p className="small-label">
                                BEHIND THE MAGIC
                            </p>

                            <h2>
                                See what the code is doing.
                            </h2>

                            <p>
                                The highlighted line follows the steps prepared by
                                Java. This is a simplified view of your Java code.
                            </p>
                        </div>

                        <span className="code-tag">
              JAVA · CODE VIEW
            </span>
                    </div>

                    <div className="terminal">
                        <div className="terminal-header">
                            <div className="terminal-lights">
                                <span />
                                <span />
                                <span />
                            </div>

                            <span>maze / solveMaze.java</span>

                            <span className="terminal-status">
                ● {isRunning ? "LIVE" : "PAUSED"}
              </span>
                        </div>

                        <div className="terminal-content">
                            <div className="code-lines">
                                {javaCode.map((line, index) => (
                                    <div
                                        key={index}
                                        className={`code-line ${
                                            currentEvent?.codeLine === index &&
                                            selectedRoute === null
                                                ? "highlighted"
                                                : ""
                                        }`}
                                    >
                    <span className="line-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                                        <code>{line || " "}</code>
                                    </div>
                                ))}
                            </div>

                            <div className="code-explanation">
                                <p className="small-label">
                                    IN PLAIN ENGLISH
                                </p>

                                <span className="explanation-sparkle">
                  ✦
                </span>

                                <p>
                                    {selectedRoute !== null
                                        ? "Choose “Return to the adventure” to follow the live code again."
                                        : currentEvent?.message ??
                                        "When you start, the active line will light up here and Pip will explain what it means."}
                                </p>
                            </div>
                        </div>
                    </div>

                    <p className="code-caption">
                        Java finds the routes before the animation begins.
                        After finding a route, the search continues until every
                        possibility has been checked.
                    </p>
                </section>

                <footer>
                    MADE FOR CURIOUS MINDS <span>✦</span> ONE STEP AT A TIME
                </footer>
            </main>
        </div>
    );
}

export default App;