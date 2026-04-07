import React from 'react';
import { Link } from 'react-router-dom';
import { LogIn, X } from 'lucide-react';

const AuthPromptModal = ({ isOpen, onClose, action = 'continue' }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 max-w-sm w-full shadow-2xl shadow-purple-500/10 animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="w-14 h-14 mx-auto mb-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center">
            <LogIn className="w-7 h-7 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Sign in required</h3>
          <p className="text-gray-400 text-sm mb-6">
            Sign in to {action}. It only takes a moment.
          </p>

          <div className="space-y-3">
            <Link
              to="/login"
              onClick={onClose}
              className="block w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl font-semibold text-center transition-all duration-200 shadow-lg shadow-purple-500/20"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              onClick={onClose}
              className="block w-full py-3 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-gray-300 rounded-xl font-medium text-center transition-all duration-200"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPromptModal;
