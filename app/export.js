// Export templates live in the app, never in lesson repos. Learner values are escaped.
(function (root) {
  // Keeps valid escapes, escapes lone quotes and backslashes, removes line breaks.
  const javaText = s => String(s).replace(/(\\["\\nt])|(["\\])|[\r\n]/g, (m, ok, bad) => ok || (bad ? '\\' + bad : ' '));
  const htmlText = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function java(v) {
    return {
      'README.md': '# My Java project\n\nRun it with JDK 21 or newer:\n\n    java src/Main.java\n',
      'src/Main.java': `public class Main {
    public static void main(String[] args) {
        String name = "${javaText(v.name ?? 'Alex')}";
        System.out.println("${javaText(v.greeting ?? 'Hello, Codefox!')}");
        System.out.println("My name is " + name);
    }
}
`
    };
  }

  function minecraft(v) {
    const command = /^[a-z]{1,20}$/.test(v.command || '') ? v.command : 'hello';
    return {
      'README.md': `# My Paper plugin\n\nBuild with JDK 25 and Maven:\n\n    mvn package\n\nCopy the jar from \`target/\` into the \`plugins\` folder of your Paper server.\nOr push this folder to GitHub: the included workflow builds the jar for you.\n\nCommand: /${command}\n`,
      'pom.xml': `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>my-plugin</artifactId>
  <version>1.0.0</version>
  <properties>
    <maven.compiler.release>25</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>
  <repositories>
    <repository>
      <id>papermc</id>
      <url>https://repo.papermc.io/repository/maven-public/</url>
    </repository>
  </repositories>
  <dependencies>
    <dependency>
      <groupId>io.papermc.paper</groupId>
      <artifactId>paper-api</artifactId>
      <version>[26.3.build,)</version>
      <scope>provided</scope>
    </dependency>
  </dependencies>
</project>
`,
      'src/main/resources/plugin.yml': `name: MyPlugin
version: 1.0.0
main: com.example.myplugin.MyPlugin
api-version: '26.3'
commands:
  ${command}:
    description: My first command
`,
      'src/main/java/com/example/myplugin/MyPlugin.java': `package com.example.myplugin;

import org.bukkit.command.Command;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.plugin.java.JavaPlugin;

public class MyPlugin extends JavaPlugin implements Listener {
    @Override
    public void onEnable() {
        getServer().getPluginManager().registerEvents(this, this);
    }

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        player.sendMessage("${javaText(v.welcome ?? 'Welcome to my server!')}");
        player.sendMessage("${javaText(v.join ?? 'Hello ')}" + player.getName());
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (command.getName().equals("${command}")) {
            sender.sendMessage("${javaText(v.reply ?? 'Hi!')}");
            return true;
        }
        return false;
    }
}
`,
      '.github/workflows/build.yml': `name: Build
on: [push, workflow_dispatch]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '25'
      - run: mvn -B package
      - uses: actions/upload-artifact@v4
        with:
          name: plugin
          path: target/*.jar
`
    };
  }

  function web(v) {
    const color = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)$/.test(v.color || '') ? v.color : 'orange';
    return {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${htmlText(v.heading ?? 'My page')}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>${htmlText(v.heading ?? 'My page')}</h1>
  <p>${htmlText(v.text ?? 'Welcome!')}</p>
</body>
</html>
`,
      'style.css': `body { font-family: sans-serif; margin: 2rem; }\nh1 { color: ${color}; }\n`
    };
  }

  function python(v) {
    return {
      'README.md': '# My Python project\n\nRun it with Python 3:\n\n    python main.py\n',
      'main.py': `name = "${javaText(v.name ?? 'Alex')}"
print("${javaText(v.greeting ?? 'Hello, Codefox!')}")
print("My name is " + name)
`
    };
  }

  function cpp(v) {
    return {
      'README.md': '# My C++ project\n\nBuild and run it:\n\n    g++ -std=c++17 main.cpp -o app\n    ./app\n',
      'main.cpp': `#include <iostream>
#include <string>

int main() {
    std::string name = "${javaText(v.name ?? 'Alex')}";
    std::cout << "${javaText(v.greeting ?? 'Hello, Codefox!')}" << std::endl;
    std::cout << "My name is " << name << std::endl;
}
`
    };
  }

  // Minimal ZIP writer (stored, no compression).
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    const le = (...fields) => { const out = []; for (const [value, size] of fields) for (let i = 0; i < size; i++) out.push((value >>> (8 * i)) & 255); return Uint8Array.from(out); };
    for (const [name, text] of Object.entries(files)) {
      const n = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc, 4], [data.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
      parts.push(le([0x04034b50, 4], ...common), n, data);
      central.push(le([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), n);
      offset += 30 + n.length + data.length;
    }
    const size = central.reduce((s, p) => s + p.length, 0), count = central.length / 2;
    const all = [...parts, ...central, le([0x06054b50, 4], [0, 2], [0, 2], [count, 2], [count, 2], [size, 4], [offset, 4], [0, 2])];
    const result = new Uint8Array(all.reduce((s, p) => s + p.length, 0));
    all.reduce((at, p) => (result.set(p, at), at + p.length), 0);
    return result;
  }

  const api = { templates: { java, minecraft, web, python, cpp }, zip };
  if (typeof module !== 'undefined') module.exports = api; else root.Exporter = api;
})(this);
