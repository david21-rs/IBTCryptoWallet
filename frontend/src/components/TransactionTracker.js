import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

function TransactionTracker({ transaction, showFogWall, onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [failed, setFailed] = useState(false);

  const steps = [
    { icon: '🔥', label: 'Lighting the Lamp', status: 'burning' },
    { icon: '🌫️', label: 'Traveling the Abyss', status: 'processing' },
    { icon: '✨', label: 'Site of Grace Discovered', status: 'completed' },
  ];

  useEffect(() => {
    if (!transaction) return;

    if (transaction.status === 'burning') {
      setCurrentStep(0);
    } else if (transaction.status === 'processing') {
      setCurrentStep(1);
    } else if (transaction.status === 'completed') {
      setCurrentStep(2);
      setTimeout(() => {
        onComplete();
      }, 2000);
    } else if (transaction.status === 'failed') {
      setFailed(true);
      setTimeout(() => {
        setFailed(false);
        onComplete();
      }, 3000);
    }
  }, [transaction]);

  return (
    <>
      {/* Fog Wall Overlay */}
      <AnimatePresence>
        {showFogWall && (
          <motion.div
            className="fog-wall-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Fog Particles */}
            <div className="fog-particles">
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  className="fog-particle"
                  style={{
                    width: Math.random() * 200 + 100,
                    height: Math.random() * 200 + 100,
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                  }}
                  animate={{
                    y: [0, -30, 0],
                    x: [0, Math.random() * 40 - 20, 0],
                    opacity: [0.3, 0.6, 0.3],
                  }}
                  transition={{
                    duration: 4 + Math.random() * 2,
                    repeat: Infinity,
                    delay: Math.random() * 2,
                  }}
                />
              ))}
            </div>

            <motion.div
              className="fog-wall-text"
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              TRAVERSING THE FOG
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* YOU DIED Screen */}
      <AnimatePresence>
        {failed && (
          <motion.div
            className="you-died"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="you-died-text"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1 }}
            >
              YOU DIED
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bonfire Progress Tracker */}
      {transaction && !failed && (
        <div className="card">
          <h3 className="card-title">⚔️ Journey Progress</h3>
          <div className="bonfire-tracker">
            <div className="bonfire-connector" />
            {steps.map((step, index) => (
              <div key={index} className="bonfire-step">
                <div className={`bonfire-icon ${index <= currentStep ? 'lit' : ''}`}>
                  {step.icon}
                </div>
                <div className={`bonfire-label ${index === currentStep ? 'active' : ''}`}>
                  {step.label}
                </div>
              </div>
            ))}
          </div>

          {transaction.txHash && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <div style={{ color: '#808080', fontSize: '0.85rem' }}>Transaction Hash:</div>
              <div style={{ 
                fontFamily: 'Courier New', 
                fontSize: '0.75rem', 
                color: '#D4AF37',
                wordBreak: 'break-all'
              }}>
                {transaction.txHash}
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                textAlign: 'center',
                marginTop: '1.5rem',
                color: '#4AFF00',
                fontSize: '1.2rem',
                fontWeight: 'bold'
              }}
            >
              Bridge Complete! Tokens arrived safely.
            </motion.div>
          )}
        </div>
      )}
    </>
  );
}

export default TransactionTracker;
