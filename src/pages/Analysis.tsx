import { useMemo, useState } from 'react'
import useCRMStore from '@/stores/useCRMStore'
import { Loader2 } from 'lucide-react'
import { DateRange } from 'react-day-picker'
import { subDays, subMonths, startOfYear, endOfYear, startOfDay, endOfDay } from 'date-fns'
import { DateRangePicker } from '@/components/DateRangePicker'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { FinancialSummaryCards } from '@/components/FinancialSummaryCards'
import { CashFlowChart } from '@/components/CashFlowChart'
import { TopClientsChart } from '@/components/TopClientsChart'
import { ExpensesByCategoryChart } from '@/components/ExpensesByCategoryChart'
import { PaymentStatusDistribution } from '@/components/PaymentStatusDistribution'
import { CashFlowForecast } from '@/components/CashFlowForecast'
import { FinancialAlerts } from '@/components/FinancialAlerts'
import { FinancialTransactionsTable } from '@/components/FinancialTransactionsTable'
import { ExportDialog } from '@/components/ExportDialog'

export default function Analysis() {
  const { payments, expenses, jobs, clients, loading } = useCRMStore()
  
  // Date range states
  const today = new Date()
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subMonths(today, 3),
    to: today,
  })
  
  const [compareMode, setCompareMode] = useState(false)
  const [compareDateRange, setCompareDateRange] = useState<DateRange | undefined>({
    from: subMonths(subMonths(today, 3), 3),
    to: subMonths(today, 3),
  })

  // Preset handlers
  const applyPreset = (preset: string) => {
    const now = new Date()
    let from: Date
    let to: Date = now

    switch (preset) {
      case '30days':
        from = subDays(now, 30)
        break
      case '3months':
        from = subMonths(now, 3)
        break
      case '6months':
        from = subMonths(now, 6)
        break
      case 'thisYear':
        from = startOfYear(now)
        to = endOfYear(now)
        break
      case 'lastYear':
        from = startOfYear(subMonths(now, 12))
        to = endOfYear(subMonths(now, 12))
        break
      default:
        from = subMonths(now, 3)
    }

    setDateRange({ from, to })
  }

  if (loading && payments.length === 0 && expenses.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center p-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!dateRange?.from || !dateRange?.to) {
    return (
      <div className="space-y-6 animate-fade-in pb-10">
        <div>
          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight mb-2 text-foreground">
            Dashboard{' '}
            <span className="font-light text-muted-foreground">Financeiro</span>
          </h1>
          <p className="text-muted-foreground max-w-lg">
            Visão completa das finanças do negócio com previsibilidade de caixa e análises detalhadas.
          </p>
        </div>

        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
              <div className="flex-1">
                <Label className="mb-2 block">Período Principal</Label>
                <DateRangePicker
                  dateRange={dateRange}
                  onDateRangeChange={setDateRange}
                  placeholder="Selecione o período de análise"
                />
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => applyPreset('30days')}>
                  30 dias
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset('3months')}>
                  3 meses
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset('6months')}>
                  6 meses
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset('thisYear')}>
                  Este ano
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset('lastYear')}>
                  Ano passado
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <div className="flex flex-col items-center justify-center min-h-[400px] border border-dashed rounded-[32px] bg-muted/10 p-8 text-center">
          <p className="text-muted-foreground">
            Selecione um período para visualizar o dashboard financeiro
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight mb-2 text-foreground">
            Dashboard{' '}
            <span className="font-light text-muted-foreground">Financeiro</span>
          </h1>
          <p className="text-muted-foreground max-w-lg">
            Visão completa das finanças do negócio com previsibilidade de caixa e análises detalhadas.
          </p>
        </div>
        <ExportDialog
          type="financial-report"
          payments={payments}
          expenses={expenses}
          defaultFormat="pdf"
        />
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
            <div className="flex-1">
              <Label className="mb-2 block">Período Principal</Label>
              <DateRangePicker
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
                placeholder="Selecione o período de análise"
              />
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => applyPreset('30days')}>
                30 dias
              </Button>
              <Button variant="outline" size="sm" onClick={() => applyPreset('3months')}>
                3 meses
              </Button>
              <Button variant="outline" size="sm" onClick={() => applyPreset('6months')}>
                6 meses
              </Button>
              <Button variant="outline" size="sm" onClick={() => applyPreset('thisYear')}>
                Este ano
              </Button>
              <Button variant="outline" size="sm" onClick={() => applyPreset('lastYear')}>
                Ano passado
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 border-t">
            <Switch
              id="compare-mode"
              checked={compareMode}
              onCheckedChange={setCompareMode}
            />
            <Label htmlFor="compare-mode" className="cursor-pointer">
              Comparar com outro período
            </Label>
          </div>

          {compareMode && (
            <div className="flex-1">
              <Label className="mb-2 block">Período de Comparação</Label>
              <DateRangePicker
                dateRange={compareDateRange}
                onDateRangeChange={setCompareDateRange}
                placeholder="Selecione o período de comparação"
              />
            </div>
          )}
        </div>
      </Card>

      {/* Summary Cards */}
      <FinancialSummaryCards
        payments={payments}
        expenses={expenses}
        jobs={jobs}
        dateRange={dateRange}
        compareDateRange={compareDateRange}
        compareMode={compareMode}
      />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CashFlowChart
          payments={payments}
          expenses={expenses}
          dateRange={dateRange}
        />
        <TopClientsChart
          payments={payments}
          clients={clients}
          dateRange={dateRange}
        />
        <ExpensesByCategoryChart
          expenses={expenses}
          dateRange={dateRange}
        />
        <PaymentStatusDistribution
          payments={payments}
          dateRange={dateRange}
        />
      </div>

      {/* Forecast */}
      <CashFlowForecast
        payments={payments}
        expenses={expenses}
        jobs={jobs}
      />

      {/* Alerts */}
      <FinancialAlerts
        payments={payments}
        expenses={expenses}
        jobs={jobs}
        clients={clients}
      />

      {/* Transactions Table */}
      <FinancialTransactionsTable
        payments={payments}
        expenses={expenses}
        dateRange={dateRange}
      />
    </div>
  )
}
