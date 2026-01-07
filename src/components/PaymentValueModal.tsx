import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { currencyMask, parseCurrency, formatCurrency } from '@/lib/utils'

interface PaymentValueModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  originalValue: number
  onConfirm: (value: number) => void
}

export function PaymentValueModal({
  open,
  onOpenChange,
  originalValue,
  onConfirm,
}: PaymentValueModalProps) {
  const [value, setValue] = useState(formatCurrency(originalValue))

  const handleConfirm = () => {
    const parsedValue = parseCurrency(value)
    if (parsedValue > 0) {
      onConfirm(parsedValue)
      onOpenChange(false)
      setValue(formatCurrency(originalValue))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Valor Real do Pagamento</DialogTitle>
          <DialogDescription>
            Esta despesa está vencida. Informe o valor real pago (incluindo juros/multas, se houver).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label>Valor Original</Label>
            <div className="text-sm text-muted-foreground mt-1">
              {originalValue.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </div>
          </div>
          <div>
            <Label htmlFor="payment-value">Valor Real Pago</Label>
            <Input
              id="payment-value"
              type="text"
              placeholder="0,00"
              value={value}
              onChange={(e) => setValue(currencyMask(e.target.value))}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm}>Confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


