import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/app-shell'

function renderShell(initialPath = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<div>Dashboard Content</div>} />
            <Route path="/fleet" element={<div>Fleet Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AppShell', () => {
  it('renders core navigation labels', () => {
    renderShell('/')

    expect(screen.getByText('FleetPulse')).toBeInTheDocument()
    expect(screen.getAllByText('Command Center').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Fleet Registry').length).toBeGreaterThan(0)
  })
})
