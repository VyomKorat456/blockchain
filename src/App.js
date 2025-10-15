import './App.css'
import React from 'react'
import web3 from './web3'
import lottery from './lottery'

class App extends React.Component {
  state = {
    lotteries: [],
    selectedLottery: null,
    message: '',
    loading: false,
    error: '',
    currentAccount: '',
    winners: {},
    participations: {},
    showWinnerModal: false,
    lastWinner: null,
  }

  async componentDidMount() {
    await this.loadContractData()
    await this.getCurrentAccount()
  }

  getCurrentAccount = async () => {
    try {
      const accounts = await web3.eth.getAccounts()
      this.setState({ currentAccount: accounts[0] || '' })
    } catch (err) {
      console.log('Error getting account:', err)
    }
  }

  loadContractData = async () => {
    try {
      const res = await lottery.methods.getLotteries().call()
      const ids = res[0]
      const names = res[1]
      const active = res[2]
      const lotteries = []

      for (let i = 0; i < ids.length; i++) {
        const id = ids[i]
        const name = names[i]
        const isActive = active[i]
        const balance = await lottery.methods.getBalance(id).call()
        const players = await lottery.methods.getPlayers(id).call()
        const entryFee = await lottery.methods.getEntryFee(id).call()

        // Get winner information
        const winnerInfo = await lottery.methods.getLotteryInfo(id).call()
        const winner = winnerInfo[0]
        const totalPrize = winnerInfo[1]
        const completedAt = winnerInfo[2]

        // Get participations
        const participationCount = await lottery.methods.getParticipationCount(id).call()
        const participations = []
        if (participationCount > 0) {
          const participationData = await lottery.methods.getParticipations(id).call()
          participations.push(...participationData)
        }

        lotteries.push({
          id,
          name,
          isActive,
          balance,
          players,
          entryFee,
          winner,
          totalPrize,
          completedAt,
          participations,
          participationCount
        })
      }

      this.setState({ lotteries })
    } catch (err) {
      this.setState({ error: 'Failed to fetch contract data' })
    }
  }

  onSubmit = async (event) => {
    event.preventDefault()
    this.setState({ loading: true, message: 'Waiting on transaction success...', error: '' })

    try {
      const accounts = await web3.eth.getAccounts()
      const { selectedLottery, lotteries } = this.state

      if (!selectedLottery) {
        throw new Error('Select a lottery first')
      }

      // Find the selected lottery to get the entry fee
      const lotteryInfo = lotteries.find(l => l.id === selectedLottery)
      if (!lotteryInfo) {
        throw new Error('Lottery not found')
      }

      await lottery.methods.enter(selectedLottery).send({
        from: accounts[0],
        value: lotteryInfo.entryFee,
      })

      this.setState({ message: 'You have been entered!' })
      await this.loadContractData()
    } catch (err) {
      this.setState({ error: err.message || 'Transaction failed' })
    } finally {
      this.setState({ loading: false })
    }
  }

  createLottery = async () => {
    const name = window.prompt('Enter lottery name')
    if (!name) return

    const entryFeeStr = window.prompt('Enter entry fee in ETH (e.g., 0.01)')
    if (!entryFeeStr) return

    const initialPrizeStr = window.prompt('Enter initial prize amount in ETH (e.g., 1.0)')
    if (!initialPrizeStr) return

    const entryFee = web3.utils.toWei(entryFeeStr, 'ether')
    const initialPrize = web3.utils.toWei(initialPrizeStr, 'ether')

    this.setState({ loading: true, error: '' })

    try {
      const accounts = await web3.eth.getAccounts()
      await lottery.methods.createLottery(name, entryFee).send({
        from: accounts[0],
        value: initialPrize
      })
      this.setState({ message: `Lottery "${name}" created with ${entryFeeStr} ETH entry fee and ${initialPrizeStr} ETH initial prize!` })
      await this.loadContractData()
    } catch (err) {
      this.setState({ error: err.message })
    } finally {
      this.setState({ loading: false })
    }
  }

  pickWinnerFor = async (id) => {
    this.setState({ loading: true, error: '' })

    try {
      const accounts = await web3.eth.getAccounts()
      await lottery.methods.pickWinner(id).send({ from: accounts[0] })
      this.setState({ message: 'Winner picked!' })
      await this.loadContractData()
    } catch (err) {
      this.setState({ error: err.message })
    } finally {
      this.setState({ loading: false })
    }
  }

  render() {
    const { lotteries = [], message, loading, error, selectedLottery, currentAccount } = this.state
    const isAdmin = currentAccount && currentAccount.toLowerCase() === '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266'

    return (
      <div className="container">
        <div className="card">
          <h2>🎲 Lottery Smart Contract</h2>
          <p className="lead">Multi-Lottery System with Admin Controls</p>

          {/* Current Account Info */}
          <div style={{ marginTop: 16, padding: 12, backgroundColor: '#f8f9fa', borderRadius: 6 }}>
            <p style={{ margin: 0 }}>
              <strong>Current Account:</strong>{' '}
              <code style={{ backgroundColor: '#fff', padding: '2px 6px', borderRadius: 3 }}>
                {currentAccount || 'Not connected'}
              </code>
              {isAdmin && (
                <span style={{ marginLeft: 8, color: '#28a745', fontSize: 14 }}>
                  👑 Admin
                </span>
              )}
            </p>
          </div>

          {/* Lotteries List */}
          <div style={{ marginTop: 20 }}>
            <h3>Lotteries</h3>
            {lotteries.length === 0 && (
              <div style={{ padding: 16, textAlign: 'center', color: '#666' }}>
                No lotteries yet
              </div>
            )}

            {lotteries.map((l) => (
              <div key={l.id} style={{ padding: 16, borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{l.name}</strong>{' '}
                      <span style={{ color: '#666' }}>(id: {l.id})</span>
                      {!l.isActive && (
                        <span style={{ marginLeft: 8, color: '#dc3545', fontSize: 12 }}>
                          🏁 COMPLETED
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className={selectedLottery === l.id ? 'primary' : 'secondary'}
                        onClick={() => this.setState({ selectedLottery: l.id })}
                        disabled={loading}
                      >
                        {selectedLottery === l.id ? 'Selected' : 'Select'}
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => this.pickWinnerFor(l.id)}
                          disabled={loading || !l.isActive}
                          style={{ backgroundColor: '#dc3545', color: 'white' }}
                        >
                          Pick Winner
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Lottery Stats */}
                  <div style={{ marginTop: 8, fontSize: 14, color: '#666' }}>
                    <div>Entry Fee: {parseFloat(web3.utils.fromWei(l.entryFee || '0', 'ether')).toFixed(4)} ETH</div>
                    <div>Players: {l.players.length} — Balance: {parseFloat(web3.utils.fromWei(l.balance || '0', 'ether')).toFixed(4)} ETH</div>
                    {l.participations && l.participations.length > 0 && (
                      <div>Total Participations: {l.participations.length}</div>
                    )}
                  </div>

                  {/* Winner Information */}
                  {l.winner && l.winner !== '0x0000000000000000000000000000000000000000' && (
                    <div style={{ marginTop: 12, padding: 12, backgroundColor: '#d4edda', borderRadius: 6, border: '1px solid #c3e6cb' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 18 }}>🏆</span>
                        <div>
                          <strong style={{ color: '#155724' }}>Winner: {l.winner.slice(0, 6)}...{l.winner.slice(-4)}</strong>
                          <div style={{ fontSize: 12, color: '#155724', marginTop: 2 }}>
                            Prize: {parseFloat(web3.utils.fromWei(l.totalPrize || '0', 'ether')).toFixed(4)} ETH
                          </div>
                        </div>
                      </div>

                      {/* Show congratulations if current user is the winner */}
                      {currentAccount && currentAccount.toLowerCase() === l.winner.toLowerCase() && (
                        <div style={{ marginTop: 8, padding: 8, backgroundColor: '#fff3cd', borderRadius: 4, textAlign: 'center' }}>
                          <strong style={{ color: '#856404' }}>🎉 Congratulations! You won this lottery! 🎉</strong>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Participation Details - Show to Admin */}
                  {isAdmin && l.participations && l.participations.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <details style={{ fontSize: 14 }}>
                        <summary style={{ cursor: 'pointer', color: '#007bff', marginBottom: 8 }}>
                          👥 View All Participations ({l.participations.length})
                        </summary>
                        <div style={{ maxHeight: '200px', overflowY: 'auto', backgroundColor: '#f8f9fa', padding: 8, borderRadius: 4 }}>
                          {l.participations.map((p, idx) => (
                            <div key={idx} style={{ padding: '4px 0', borderBottom: '1px solid #dee2e6', fontSize: 12 }}>
                              <code style={{ backgroundColor: '#fff', padding: '2px 4px', borderRadius: 3 }}>
                                {p.participant.slice(0, 6)}...{p.participant.slice(-4)}
                              </code>
                              {' → '}
                              <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                                {parseFloat(web3.utils.fromWei(p.amount || '0', 'ether')).toFixed(4)} ETH
                              </span>
                              {' at '}
                              <span style={{ color: '#666' }}>
                                {new Date(p.timestamp * 1000).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Enter Lottery Form */}
          <div style={{ marginTop: 24 }}>
            <h3>Enter Lottery</h3>
            {selectedLottery && (
              <div style={{ marginBottom: 16, padding: 12, backgroundColor: '#e9ecef', borderRadius: 6 }}>
                <div style={{ fontSize: 14, color: '#495057' }}>
                  <strong>Selected Lottery:</strong> {lotteries.find(l => l.id === selectedLottery)?.name}
                </div>
                <div style={{ fontSize: 14, color: '#495057', marginTop: 4 }}>
                  <strong>Entry Fee:</strong>{' '}
                  <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                    {parseFloat(web3.utils.fromWei(lotteries.find(l => l.id === selectedLottery)?.entryFee || '0', 'ether')).toFixed(4)} ETH
                  </span>
                </div>
              </div>
            )}
            <form onSubmit={this.onSubmit}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'end' }}>
                <div style={{ flex: 1 }}>
                  <button
                    type="submit"
                    disabled={loading || !selectedLottery}
                    style={{
                      width: '100%',
                      padding: '12px',
                      backgroundColor: selectedLottery ? '#007bff' : '#6c757d',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: selectedLottery ? 'pointer' : 'not-allowed'
                    }}
                  >
                    {loading ? 'Processing...' : 'Enter Lottery (Fixed Fee)'}
                  </button>
                </div>
              </div>
            </form>
            {!selectedLottery && (
              <div style={{ marginTop: 8, fontSize: 14, color: '#6c757d', fontStyle: 'italic' }}>
                Please select a lottery above to see entry details
              </div>
            )}
          </div>

          {/* Admin Controls */}
          {isAdmin && (
            <div style={{ marginTop: 24 }}>
              <h3>Admin Controls</h3>
              <button
                onClick={this.createLottery}
                disabled={loading}
                style={{ backgroundColor: '#28a745', color: 'white', padding: '8px 16px' }}
              >
                Create New Lottery
              </button>
            </div>
          )}

          {/* Status Messages */}
          <div style={{ marginTop: 16 }}>
            {loading && (
              <div style={{ padding: 8, backgroundColor: '#fff3cd', borderRadius: 4, color: '#856404' }}>
                {message}
              </div>
            )}
            {!loading && message && (
              <div style={{ padding: 8, backgroundColor: '#d4edda', borderRadius: 4, color: '#155724' }}>
                {message}
              </div>
            )}
            {error && (
              <div style={{ padding: 8, backgroundColor: '#f8d7da', borderRadius: 4, color: '#721c24' }}>
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }
}

export default App
