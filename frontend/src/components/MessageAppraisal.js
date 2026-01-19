import React, { useState, useEffect } from 'react';

const WORD_BANK = [
  'Try', 'ahead', 'but', 'beware', 'treasure', 'boss',
  'hole', 'praise', 'the', 'bridge', 'token', 'likely',
  'safe', 'danger', 'here', 'good', 'bad', 'amazing'
];

function MessageAppraisal() {
  const [messages, setMessages] = useState([]);
  const [selectedWords, setSelectedWords] = useState([]);
  const [showComposer, setShowComposer] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('bridgeMessages');
    if (saved) {
      setMessages(JSON.parse(saved));
    }
  }, []);

  const toggleWord = (word) => {
    if (selectedWords.includes(word)) {
      setSelectedWords(selectedWords.filter(w => w !== word));
    } else if (selectedWords.length < 5) {
      setSelectedWords([...selectedWords, word]);
    }
  };

  const submitMessage = () => {
    if (selectedWords.length < 3) {
      alert('Select at least 3 words!');
      return;
    }

    const newMessage = {
      text: selectedWords.join(' '),
      timestamp: Date.now(),
      id: Date.now(),
    };

    const updated = [newMessage, ...messages].slice(0, 10);
    setMessages(updated);
    localStorage.setItem('bridgeMessages', JSON.stringify(updated));

    setSelectedWords([]);
    setShowComposer(false);
    alert('Message appraisal left!');
  };

  return (
    <div className="card" style={{ maxWidth: '500px' }}>
      <h3 className="card-title">Message Appraisals</h3>

      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <button
          className="btn"
          onClick={() => setShowComposer(!showComposer)}
        >
          {showComposer ? 'Cancel' : 'Leave Message'}
        </button>
      </div>

      {/* Message Composer */}
      {showComposer && (
        <div style={{ marginBottom: '2rem', padding: '1rem', background: 'rgba(30,30,30,0.6)', borderRadius: '8px' }}>
          <div style={{ marginBottom: '1rem' }}>
            <strong>Selected ({selectedWords.length}/5):</strong>
            <div style={{ color: '#D4AF37', fontSize: '1.2rem', margin: '0.5rem 0' }}>
              {selectedWords.join(' ') || 'Choose words below...'}
            </div>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(3, 1fr)', 
            gap: '0.5rem',
            marginBottom: '1rem'
          }}>
            {WORD_BANK.map(word => (
              <button
                key={word}
                className="btn"
                onClick={() => toggleWord(word)}
                style={{
                  padding: '0.5rem',
                  fontSize: '0.9rem',
                  background: selectedWords.includes(word) ? '#D4AF37' : undefined,
                  color: selectedWords.includes(word) ? '#1a1a1a' : undefined,
                  opacity: selectedWords.length >= 5 && !selectedWords.includes(word) ? 0.3 : 1,
                }}
              >
                {word}
              </button>
            ))}
          </div>

          <button
            className="btn btn-primary"
            onClick={submitMessage}
            style={{ width: '100%' }}
            disabled={selectedWords.length < 3}
          >
            Submit Message
          </button>
        </div>
      )}

      {/* Message Feed */}
      <div className="message-feed">
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: '#808080', padding: '2rem' }}>
            No messages yet. Be the first to leave one!
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className="message-item">
            <div className="message-text">"{msg.text}"</div>
            <div className="message-meta">
              {new Date(msg.timestamp).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MessageAppraisal;
