import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DashboardPage } from '@/pages/dashboard-page'

describe('DashboardPage', () => {
  it('renders overview content from the demo fallback', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText(/Operational trust for live fleets/i)).toBeInTheDocument()
    expect(await screen.findByText('Tracked assets')).toBeInTheDocument()
    expect(await screen.findByText('Live fleet constellation')).toBeInTheDocument()
  })
})
