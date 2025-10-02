'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Circle, RotateCw, Loader2 } from 'lucide-react';
import { getAiMove } from '@/ai/flows/ai-opponent-moves';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";

type Player = 'X' | 'O';
type Board = (Player | null)[];

const winningCombinations = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6]             // diagonals
];

const PLAYER: Player = 'X';
const AI: Player = 'O';

const PlayerIcon = ({ player, className }: { player: Player, className?: string }) => {
  const iconProps = {
    className: cn("text-primary animate-in fade-in zoom-in-75", className),
    strokeWidth: 3,
  };
  if (player === 'X') return <X {...iconProps} />;
  return <Circle {...iconProps} />;
};


export default function Home() {
  const [board, setBoard] = useState<Board>(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState<Player>(PLAYER);
  const [winner, setWinner] = useState<Player | 'draw' | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);

  const { toast } = useToast();

  const checkWinner = useCallback((currentBoard: Board): { winner: Player | 'draw' | null, line: number[] | null } => {
    for (const combination of winningCombinations) {
      const [a, b, c] = combination;
      if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
        return { winner: currentBoard[a], line: combination };
      }
    }

    if (currentBoard.every(cell => cell !== null)) {
      return { winner: 'draw', line: null };
    }

    return { winner: null, line: null };
  }, []);

  const handlePlayerMove = (index: number) => {
    if (board[index] || winner || currentPlayer !== PLAYER || isAiThinking) return;

    const newBoard = [...board];
    newBoard[index] = PLAYER;
    setBoard(newBoard);

    const { winner: newWinner, line } = checkWinner(newBoard);
    if (newWinner) {
      setWinner(newWinner);
      setWinningLine(line);
    } else {
      setCurrentPlayer(AI);
    }
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setCurrentPlayer(PLAYER);
    setWinner(null);
    setIsAiThinking(false);
    setWinningLine(null);
  };
  
  useEffect(() => {
    if (currentPlayer !== AI || winner) {
      return;
    }

    const performAiMove = async () => {
      setIsAiThinking(true);
      let move: number | null = null;
      
      try {
        const response = await getAiMove({ board, player: AI });
        move = response.move;
        if (board[move] !== null) {
          move = null; // Invalidate if AI returns a taken cell.
        }
      } catch (error) {
        console.error("AI Error:", error);
        toast({
          title: "AI Error",
          description: "Could not get AI move, making a random one.",
          variant: "destructive",
        });
      }

      // If AI fails or returns invalid move, pick a random valid one.
      if (move === null) {
        const availableMoves = board.map((cell, i) => cell === null ? i : null).filter(i => i !== null) as number[];
        if (availableMoves.length > 0) {
          move = availableMoves[Math.floor(Math.random() * availableMoves.length)];
        }
      }

      if (move !== null) {
        const newBoard = [...board];
        newBoard[move] = AI;
        const { winner: newWinner, line } = checkWinner(newBoard);
        setBoard(newBoard);
        if (newWinner) {
          setWinner(newWinner);
          setWinningLine(line);
        } else {
          setCurrentPlayer(PLAYER);
        }
      }
      setIsAiThinking(false);
    };

    const timer = setTimeout(performAiMove, 500);
    return () => clearTimeout(timer);
  }, [currentPlayer, board, winner, toast, checkWinner]);


  const getStatusMessage = () => {
    if (winner) {
      if (winner === 'draw') return "It's a draw!";
      return winner === PLAYER ? 'You win!' : 'AI wins!';
    }
    return currentPlayer === PLAYER ? 'Your turn' : 'AI is thinking...';
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 font-body">
      <Card className="w-full max-w-sm sm:max-w-md shadow-2xl rounded-2xl">
        <CardHeader className="text-center pt-8">
          <CardTitle className="text-3xl sm:text-4xl font-bold font-headline tracking-tight">Noughts and Crosses</CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 aspect-square">
            {board.map((cell, index) => (
              <button
                key={index}
                onClick={() => handlePlayerMove(index)}
                disabled={!!cell || !!winner || currentPlayer === AI}
                className={cn(
                  "flex items-center justify-center rounded-lg border-2 bg-card transition-all duration-200 aspect-square",
                  "disabled:cursor-not-allowed",
                  "enabled:hover:bg-accent enabled:hover:scale-105 enabled:active:scale-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 enabled:focus:bg-accent",
                  winningLine?.includes(index) ? "bg-primary/20 border-primary scale-105" : "border-border"
                )}
                aria-label={`Cell ${index + 1}: ${cell ? `Player ${cell}` : 'Empty'}`}
              >
                {cell && <PlayerIcon player={cell} className="h-1/2 w-1/2" />}
              </button>
            ))}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 p-4 sm:p-6 pt-2 sm:pt-4">
          <div className="text-lg sm:text-xl font-semibold h-7 flex items-center justify-center gap-2 text-muted-foreground">
            {isAiThinking && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
            <span className={cn(winner && "text-foreground font-bold animate-in fade-in-0 zoom-in-95")}>
              {getStatusMessage()}
            </span>
          </div>
          <Button onClick={resetGame} variant="outline" className="w-full">
            <RotateCw className="mr-2 h-4 w-4" />
            New Game
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
