'use server';

/**
 * @fileOverview Implements the AI opponent's move selection for Tic-Tac-Toe.
 *
 * - getAiMove - Determines the AI's next move on the Tic-Tac-Toe board.
 * - GetAiMoveInput - The input type for the getAiMove function, representing the current board state.
 * - GetAiMoveOutput - The return type for the getAiMove function, indicating the AI's chosen move.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetAiMoveInputSchema = z.object({
  board: z.array(z.string().nullable()).length(9).describe('The current state of the Tic-Tac-Toe board.  Each element represents a cell, with null indicating an empty cell, \'X\' representing player X, and \'O\' representing player O.'),
  player: z.enum(['X', 'O']).describe('The AI player.'),
});
export type GetAiMoveInput = z.infer<typeof GetAiMoveInputSchema>;

const GetAiMoveOutputSchema = z.object({
  move: z.number().int().min(0).max(8).describe('The index (0-8) of the AI player\'s chosen move on the board.'),
});
export type GetAiMoveOutput = z.infer<typeof GetAiMoveOutputSchema>;

export async function getAiMove(input: GetAiMoveInput): Promise<GetAiMoveOutput> {
  return getAiMoveFlow(input);
}

const getAiMovePrompt = ai.definePrompt({
  name: 'getAiMovePrompt',
  input: {schema: GetAiMoveInputSchema},
  output: {schema: GetAiMoveOutputSchema},
  prompt: `You are an unbeatable Tic-Tac-Toe AI. Given the current board state and which player you are, choose the best move to play.

Board State: {{{board}}}
Your Player: {{{player}}}

Output the index of your chosen move (0-8). Make sure the chosen move is valid (i.e., the cell is currently empty). Do not output any other explanation. Just the number.
`,
});

const getAiMoveFlow = ai.defineFlow(
  {
    name: 'getAiMoveFlow',
    inputSchema: GetAiMoveInputSchema,
    outputSchema: GetAiMoveOutputSchema,
  },
  async input => {
    const {output} = await getAiMovePrompt(input);
    return output!;
  }
);
