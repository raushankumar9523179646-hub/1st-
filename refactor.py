import os
import re

modules_dir = os.path.join(os.getcwd(), 'server', 'src', 'modules')

for root, dirs, files in os.walk(modules_dir):
    for f in files:
        if f.endswith('.controller.js'):
            filepath = os.path.join(root, f)
            with open(filepath, 'r') as file:
                content = file.read()
            
            # Update function signature
            content = re.sub(r'async \(\s*req\s*,\s*res\s*\)', 'async (req, res, next)', content)
            
            # Replace local error blocks with next(error)
            # Match strictly starting from "catch (error) {" down to the closing brace of the catch block
            # This handles variation between single line responses and multi-line return res.status(...)
            content = re.sub(r'catch\s*\(\s*error\s*\)\s*\{[\s\S]*?res\.status[\s\S]*?\}\s*;?\s*\}', r'catch (error) {\n        next(error);\n    }', content)
            
            with open(filepath, 'w') as file:
                file.write(content)
                
print("Refactoring complete.")
