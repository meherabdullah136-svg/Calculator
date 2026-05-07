/**
 * LuminaCalc - Professional Scientific Calculator
 * A portfolio-ready calculator with scientific functions, history, and keyboard support
 */

class Calculator {
    constructor() {
        this.display = document.getElementById('result');
        this.preview = document.getElementById('preview');
        this.historyList = document.getElementById('history-list');
        this.currentExpression = '';
        this.shouldResetDisplay = false;
        this.history = this.loadHistory();
        this.isScientificMode = false;
        this.angleMode = 'deg'; // 'deg' or 'rad'
        
        this.init();
    }

    init() {
        this.setupButtonListeners();
        this.setupKeyboardListeners();
        this.setupScientificToggle();
        this.setupThemeToggle();
        this.setupAngleToggle();
        this.setupClearHistory();
        this.renderHistory();
        this.updatePreview();
    }

    // Safe math evaluation - NO eval() used
    safeEvaluate(expression) {
        try {
            // Replace mathematical constants first
            let processed = expression
                .replace(/π/g, Math.PI.toString())
                .replace(/e/g, Math.E.toString());

            // Replace scientific functions with Math equivalents
            processed = this.replaceScientificFunctions(processed);

            // Validate allowed characters only
            const allowedPattern = /[\d+\-*/().\s^%!]/;
            const remainingChars = processed.replace(/Math\.[a-zA-Z0-9]+/g, '').replace(/\s+/g, '');
            if (remainingChars.length > 0 && !remainingChars.split('').every(c => allowedPattern.test(c))) {
                throw new Error('Invalid characters in expression');
            }

            // Replace power operator
            processed = processed.replace(/\^/g, '**');

            // Replace percentage
            processed = processed.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

            // Replace factorial (simple integer factorial)
            processed = processed.replace(/(\d+)!/g, (match, n) => this.factorial(parseInt(n)));

            // Wrap in try-catch for the actual evaluation
            const result = this.evaluateExpression(processed);
            
            if (!Number.isFinite(result)) {
                throw new Error('Invalid result');
            }

            return this.roundResult(result);
        } catch (error) {
            console.error('Evaluation error:', error);
            throw new Error('Invalid expression');
        }
    }

    replaceScientificFunctions(expression) {
        const radianFactor = this.angleMode === 'deg' ? ` * (${Math.PI}/180)` : '';
        
        const replacements = {
            'sin(': `Math.sin(`,
            'cos(': `Math.cos(`,
            'tan(': `Math.tan(`,
            'asin(': `Math.asin(`,
            'acos(': `Math.acos(`,
            'atan(': `Math.atan(`,
            'log(': 'Math.log10(',
            'ln(': 'Math.log(',
            'sqrt(': 'Math.sqrt(',
            'abs(': 'Math.abs(',
        };

        let result = expression;
        
        // Handle trigonometric functions with angle conversion
        if (this.angleMode === 'deg') {
            // For degree mode, wrap the argument in radians conversion
            result = result.replace(/sin\s*\(/g, 'Math.sin((Math.PI/180)*(');
            result = result.replace(/cos\s*\(/g, 'Math.cos((Math.PI/180)*(');
            result = result.replace(/tan\s*\(/g, 'Math.tan((Math.PI/180)*(');
            // Close the extra parenthesis for radian conversion
            result = this.closeTrigParentheses(result);
        } else {
            // Radian mode - direct replacement
            result = result.replace(/sin\s*\(/g, 'Math.sin(');
            result = result.replace(/cos\s*\(/g, 'Math.cos(');
            result = result.replace(/tan\s*\(/g, 'Math.tan(');
        }
        
        // Other scientific functions
        for (const [key, value] of Object.entries(replacements)) {
            if (!key.startsWith('sin') && !key.startsWith('cos') && !key.startsWith('tan')) {
                result = result.replaceAll(key, value);
            }
        }
        
        return result;
    }

    closeTrigParentheses(expression) {
        // Add closing parenthesis for the radian conversion wrapper
        let result = '';
        let depth = 0;
        let i = 0;
        
        while (i < expression.length) {
            const char = expression[i];
            
            // Check if we're at a Math.sin(/cos/tan pattern
            if (expression.slice(i).startsWith('Math.sin((') || 
                expression.slice(i).startsWith('Math.cos((') || 
                expression.slice(i).startsWith('Math.tan((')) {
                result += expression.slice(i, i + 10); // "Math.sin((" etc
                i += 10;
                depth = 1;
                
                // Copy until we find the matching close paren
                while (i < expression.length && depth > 0) {
                    const c = expression[i];
                    if (c === '(') depth++;
                    if (c === ')') depth--;
                    result += c;
                    i++;
                }
                
                // Add the extra closing paren for radian conversion
                if (depth === 0) {
                    result += ')';
                }
            } else {
                result += char;
                i++;
            }
        }
        
        return result;
    }

    toRadians(degrees) {
        return this.angleMode === 'deg' ? degrees * (Math.PI / 180) : degrees;
    }

    factorial(n) {
        if (n < 0) return NaN;
        if (n === 0 || n === 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) result *= i;
        return result;
    }

    evaluateExpression(expr) {
        // Use Function constructor instead of eval for better sandboxing
        return new Function('Math', `"use strict"; return (${expr})`)(Math);
    }

    roundResult(num) {
        if (Number.isInteger(num)) return num;
        return Math.round(num * 1e10) / 1e10;
    }

    appendValue(value) {
        if (this.shouldResetDisplay) {
            this.currentExpression = '';
            this.shouldResetDisplay = false;
        }

        // Prevent multiple operators in sequence
        const lastChar = this.currentExpression.slice(-1);
        const operators = ['+', '-', '*', '/', '^'];
        
        if (operators.includes(value) && operators.includes(lastChar)) {
            this.currentExpression = this.currentExpression.slice(0, -1) + value;
        } else {
            this.currentExpression += value;
        }

        this.updateDisplay();
        this.updatePreview();
    }

    appendFunction(func) {
        if (this.shouldResetDisplay) {
            this.currentExpression = '';
            this.shouldResetDisplay = false;
        }
        this.currentExpression += func + '(';
        this.updateDisplay();
    }

    appendConstant(constant) {
        if (this.shouldResetDisplay) {
            this.currentExpression = '';
            this.shouldResetDisplay = false;
        }
        this.currentExpression += constant;
        this.updateDisplay();
        this.updatePreview();
    }

    clear() {
        this.currentExpression = '';
        this.shouldResetDisplay = false;
        this.updateDisplay();
        this.updatePreview();
    }

    delete() {
        this.currentExpression = this.currentExpression.slice(0, -1);
        this.updateDisplay();
        this.updatePreview();
    }

    calculate() {
        if (!this.currentExpression) return;

        try {
            const result = this.safeEvaluate(this.currentExpression);
            
            // Add to history
            this.addToHistory(this.currentExpression, result);
            
            this.currentExpression = result.toString();
            this.shouldResetDisplay = true;
            this.updateDisplay();
            this.preview.textContent = '';
            
            // Visual feedback
            this.display.classList.add('calculate-flash');
            setTimeout(() => this.display.classList.remove('calculate-flash'), 200);
            
        } catch (error) {
            this.display.value = 'Error';
            this.preview.textContent = error.message;
            this.shouldResetDisplay = true;
        }
    }

    updateDisplay() {
        this.display.value = this.currentExpression || '0';
    }

    updatePreview() {
        if (!this.currentExpression) {
            this.preview.textContent = '';
            return;
        }

        try {
            const result = this.safeEvaluate(this.currentExpression);
            this.preview.textContent = '= ' + result;
        } catch {
            this.preview.textContent = '';
        }
    }

    addToHistory(expression, result) {
        const entry = {
            expression,
            result,
            timestamp: Date.now()
        };
        
        this.history.unshift(entry);
        if (this.history.length > 50) this.history.pop();
        
        this.saveHistory();
        this.renderHistory();
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<div class="history-empty">No calculations yet</div>';
            return;
        }

        this.historyList.innerHTML = this.history.map((entry, index) => `
            <div class="history-item" data-index="${index}">
                <div class="history-expression">${entry.expression}</div>
                <div class="history-result">= ${entry.result}</div>
            </div>
        `).join('');

        // Add click handlers to history items
        this.historyList.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                this.currentExpression = this.history[index].result.toString();
                this.updateDisplay();
                this.updatePreview();
            });
        });
    }

    loadHistory() {
        try {
            return JSON.parse(localStorage.getItem('calculatorHistory')) || [];
        } catch {
            return [];
        }
    }

    saveHistory() {
        localStorage.setItem('calculatorHistory', JSON.stringify(this.history));
    }

    clearHistory() {
        this.history = [];
        this.saveHistory();
        this.renderHistory();
    }

    setupButtonListeners() {
        document.querySelectorAll('.btn').forEach(button => {
            button.addEventListener('click', () => {
                const action = button.dataset.action;
                const value = button.dataset.value;

                switch (action) {
                    case 'clear':
                        this.clear();
                        break;
                    case 'delete':
                        this.delete();
                        break;
                    case 'calculate':
                        this.calculate();
                        break;
                    case 'function':
                        this.appendFunction(value);
                        break;
                    case 'constant':
                        this.appendConstant(value);
                        break;
                    default:
                        this.appendValue(value);
                }
            });
        });
    }

    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            const key = e.key;

            // Numbers and operators
            if (/^[0-9.\+\-\*\/\^\%\(\)!]$/.test(key)) {
                e.preventDefault();
                this.appendValue(key);
            }

            // Enter to calculate
            if (key === 'Enter') {
                e.preventDefault();
                this.calculate();
            }

            // Escape to clear
            if (key === 'Escape') {
                e.preventDefault();
                this.clear();
            }

            // Backspace to delete
            if (key === 'Backspace') {
                e.preventDefault();
                this.delete();
            }

            // Special keys
            if (key === 'p') this.appendConstant('π');
            if (key === 's') this.appendFunction('sin');
            if (key === 'c') this.appendFunction('cos');
            if (key === 't') this.appendFunction('tan');
            if (key === 'l') this.appendFunction('log');
            if (key === 'r') this.appendFunction('sqrt');
        });
    }

    setupScientificToggle() {
        const toggle = document.getElementById('scientific-toggle');
        const scientificPad = document.getElementById('scientific-pad');
        
        toggle?.addEventListener('click', () => {
            this.isScientificMode = !this.isScientificMode;
            scientificPad.classList.toggle('hidden', !this.isScientificMode);
            toggle.classList.toggle('active', this.isScientificMode);
            toggle.textContent = this.isScientificMode ? 'Standard' : 'Scientific';
        });
    }

    setupThemeToggle() {
        const toggle = document.getElementById('theme-toggle');
        const html = document.documentElement;
        
        // Load saved theme
        const savedTheme = localStorage.getItem('calculatorTheme') || 'dark';
        html.setAttribute('data-theme', savedTheme);
        toggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

        toggle?.addEventListener('click', () => {
            const currentTheme = html.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('calculatorTheme', newTheme);
            toggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
        });
    }

    setupAngleToggle() {
        const toggle = document.getElementById('angle-toggle');
        
        toggle?.addEventListener('click', () => {
            this.angleMode = this.angleMode === 'deg' ? 'rad' : 'deg';
            toggle.textContent = this.angleMode.toUpperCase();
            this.updatePreview();
        });
    }

    setupClearHistory() {
        document.getElementById('clear-history')?.addEventListener('click', () => {
            this.clearHistory();
        });
    }
}

// Initialize calculator when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.calculator = new Calculator();
});
