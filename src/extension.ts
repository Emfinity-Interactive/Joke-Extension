// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
    // Scheduled jokes
    const config = vscode.workspace.getConfiguration('jokeExtension');
    const intervalMin = config.get<number>('interval', 0);
    let jokeInterval: NodeJS.Timeout | undefined;
    const modal = config.get<boolean>('modal', true);
    if (intervalMin && intervalMin > 0) {
        jokeInterval = setInterval(async () => {
            try {
                const category = config.get<string>('category', 'Programming');
                const language = config.get<string>('language', 'en');
                const fetch = async (url: string) => (await import('node-fetch')).default(url);
                const res = await fetch(`https://v2.jokeapi.dev/joke/${category}?lang=${language}`);
                const data: any = await res.json();
                let joke = '';
                if (data.type === 'single') {
                    joke = data.joke;
                } else {
                    joke = `${data.setup}\n\n${data.delivery}`;
                }
                vscode.window.showInformationMessage(`[Scheduled Joke]\n${joke}`, { modal }, 'Copy', 'Favorite');
            } catch (error) {
                vscode.window.showErrorMessage('Failed to fetch scheduled joke: ' + String(error));
            }
        }, intervalMin * 60 * 1000);
        context.subscriptions.push({ dispose: () => jokeInterval && clearInterval(jokeInterval) });
    }

    // Use the console to output diagnostic information (console.log) and errors (console.error)
    // This line of code will only be executed once when your extension is activated
    console.log('Congratulations, your extension "joke-extension" is now active!');

    // The command has been defined in the package.json file
    // Now provide the implementation of the command with registerCommand
    // The commandId parameter must match the command field in package.json
    const disposable = vscode.commands.registerCommand('joke-extension.showJoke', async () => {
        // Get category and language from settings
        const config = vscode.workspace.getConfiguration('jokeExtension');
        const category = config.get<string>('category', 'Programming');
        const language = config.get<string>('language', 'en');
        try {
            const fetch = async (url: string) => (await import('node-fetch')).default(url);
            const res = await fetch(`https://v2.jokeapi.dev/joke/${category}?lang=${language}`);
            const data: any = await res.json();
            let joke = '';
            if (data.type === 'single') {
                joke = data.joke;
            } else {
                joke = `${data.setup}\n\n${data.delivery}`;
            }
            // Add every shown joke to history (keep only last 5)
            const workspaceFolders = vscode.workspace.workspaceFolders;
            let historyPath: string;
            if (workspaceFolders && workspaceFolders.length > 0) {
                historyPath = workspaceFolders[0].uri.fsPath + '/joke-history.txt';
            } else {
                historyPath = __dirname + '/joke-history.txt';
            }
            const fs = await import('fs');
            fs.readFile(historyPath, 'utf8', (err, data) => {
                let jokes: string[] = [];
                if (!err && data) {
                    jokes = data.split('\n---\n').map(j => j.trim()).filter(j => j.length > 0);
                }
                jokes.push(joke);
                if (jokes.length > 5) {
                    jokes = jokes.slice(jokes.length - 5);
                }
                const newData = jokes.join('\n---\n') + '\n---\n';
                fs.writeFile(historyPath, newData, () => {});
            });
            const modal = config.get<boolean>('modal', true);
            const action = await vscode.window.showInformationMessage(joke, { modal }, 'Copy', 'Favorite');
            if (action === 'Copy') {
                await vscode.env.clipboard.writeText(joke);
                vscode.window.showInformationMessage('Joke copied to clipboard!');
            } else if (action === 'Favorite') {
                const workspaceFolders = vscode.workspace.workspaceFolders;
                let favPath: string;
                if (workspaceFolders && workspaceFolders.length > 0) {
                    favPath = workspaceFolders[0].uri.fsPath + '/favorite-jokes.txt';
                } else {
                    favPath = __dirname + '/favorite-jokes.txt';
                }
                const fs = await import('fs');
                fs.appendFile(favPath, joke + '\n---\n', err => {
                    if (err) {
                        vscode.window.showErrorMessage('Failed to save favorite joke: ' + String(err));
                    } else {
                        vscode.window.showInformationMessage('Joke added to favorites!');
                    }
                });
            }
        } catch (error) {
            vscode.window.showErrorMessage('Failed to fetch joke: ' + String(error));
        }
    });

    context.subscriptions.push(disposable);

    // Command to show joke history
    const showHistory = vscode.commands.registerCommand('joke-extension.showHistory', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        let historyPath: string;
        if (workspaceFolders && workspaceFolders.length > 0) {
            historyPath = workspaceFolders[0].uri.fsPath + '/joke-history.txt';
        } else {
            historyPath = __dirname + '/joke-history.txt';
        }
        const fs = await import('fs');
        fs.readFile(historyPath, 'utf8', (err, data) => {
            if (err) {
                vscode.window.showErrorMessage('No joke history found.');
            } else {
                vscode.window.showInformationMessage(data, { modal: true });
            }
        });
    });
    context.subscriptions.push(showHistory);
}

// This method is called when your extension is deactivated
export function deactivate() {}
