// =============================================================================
// COMPONENTE REGISTER BUTTON - Module 4: Event Pass
// =============================================================================
// Botón para registrarse en un evento con actualización optimista.
//
// ## useOptimistic (React 19)
// Este hook permite actualizar la UI inmediatamente antes de que
// la operación del servidor complete. Si falla, React revierte
// automáticamente al estado anterior.
//
// ## Patrón de Actualización Optimista
// 1. Usuario hace clic
// 2. UI se actualiza inmediatamente (optimistic)
// 3. Server Action se ejecuta
// 4. Si falla, UI se revierte automáticamente
// 5. Si éxito, estado se confirma
// =============================================================================

'use client';

import { useOptimistic, useTransition, useState} from 'react';
import { Button } from '@/components/ui/button';
import { registerForEventAction } from '@/actions/eventActions';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { serialize } from 'v8';

interface RegisterButtonProps {
  eventId: string;
  availableSpots: number;
  isAvailable: boolean;
}

/**
 * Botón de registro con actualización optimista.
 *
 * ## Flujo
 * 1. Al hacer clic, `addOptimistic` actualiza spots inmediatamente (-1)
 * 2. `startTransition` inicia la Server Action
 * 3. Mientras pending=true, mostramos spinner
 * 4. Si falla, React revierte automáticamente
 */
export function RegisterButton({
  eventId,
  availableSpots,
  isAvailable,
}: RegisterButtonProps): React.ReactElement {
  /**
   * useTransition permite marcar actualizaciones como no urgentes.
   * isPending indica si hay una transición en progreso.
   */
  const [isPending, startTransition] = useTransition();

  // Estado para feedback de éxito/error
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  /**
   * useOptimistic crea un estado optimista.
   *
   * @param initialValue - Valor inicial (plazas disponibles)
   * @param reducer - Función que calcula el nuevo valor optimista
   */
  const [optimisticSpots, addOptimistic] = useOptimistic(
    availableSpots,
    // Reducer: cuando se registra, restamos 1
    (currentSpots: number, _action: 'register') => Math.max(0, currentSpots - 1)
  );

  // Estado derivado
  const showRegistered = optimisticSpots < availableSpots;
  const canRegister = isAvailable && optimisticSpots > 0 && !showRegistered;

  /**
   * Handler del registro.
   */
  async function handleRegister(): Promise<void> {
    //lipiar feedback 
    setFeedback(null);

    // 1. Actualización optimista inmediata
    addOptimistic('register');

    // 2. Ejecutar Server Action en una transición
    startTransition(async () => {
      const result = await registerForEventAction(eventId);

      if (!result.success) {
        setFeedback({
          type: 'error', 
           message: result.message ?? 'No se pudo completar el registro.',
        });
        // Si falla, podríamos mostrar un toast de error
        // El estado optimista se revierte automáticamente
        
      }else {
        setFeedback({
          type: 'success',
          message: result.message ?? '¡Te has registrado correctamente!',
        });
      }
    });
  }


  return (
    <div className="space-y-2">
      {/* Botón principal */}
      {showRegistered && !feedback?.type.includes('error') ? (
        <Button variant="secondary" disabled className="w-full gap-2">
          <CheckCircle className="h-4 w-4 text-green-500" />
          ¡Registrado!
        </Button>
      ) : !canRegister && !showRegistered ? (
        <Button variant="secondary" disabled className="w-full">
          {optimisticSpots === 0 ? 'Evento Agotado' : 'No disponible'}
        </Button>
      ) : (
        <Button
          onClick={handleRegister}
          disabled={isPending}
          className={cn('w-full gap-2', isPending && 'cursor-wait')}
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Registrando...
            </>
          ) : (
            `Registrarme (${optimisticSpots} ${optimisticSpots === 1 ? 'plaza' : 'plazas'})`
          )}
        </Button>
      )}

      {/* Feedback de éxito o error */}
      {feedback && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-md px-3 py-2 text-sm',
            feedback.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0" />
          )}
          {feedback.message}
        </div>
      )}
    </div>
  );
}
